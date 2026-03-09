import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// ─── Config & Helpers ───────────────────────────────────────────────────────

/** Read API config from environment at call time so late-set vars are picked up. */
function getConfig() {
  return {
    apiUrl: process.env.EARLYCORE_API_URL || "https://api.earlycore.dev",
    apiKey: process.env.EARLYCORE_API_KEY || "",
  };
}

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;
const IDEMPOTENT_METHODS = new Set(["GET", "HEAD", "PUT", "DELETE", "OPTIONS"]);

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class ApiKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiKeyError";
  }
}

class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RateLimitError";
  }
}

/** Make an authenticated request to the EarlyCore API with retry on idempotent 5xx errors. */
async function apiRequest(
  method: string,
  path: string,
  body?: Record<string, unknown>,
  retries = MAX_RETRIES
): Promise<unknown> {
  const { apiUrl, apiKey } = getConfig();

  if (!apiKey) {
    throw new Error(
      "EARLYCORE_API_KEY not set. Get your key from https://app.earlycore.dev/settings/api-keys"
    );
  }

  const url = new URL(`/api/v1${path}`, apiUrl).toString();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  const isRetryable = IDEMPOTENT_METHODS.has(method.toUpperCase());
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => "Unknown error");
        if (response.status === 401) {
          throw new ApiKeyError("Invalid API key. Check EARLYCORE_API_KEY.");
        }
        if (response.status === 429) {
          throw new RateLimitError(
            "Rate limit exceeded. Please wait before retrying."
          );
        }
        if (response.status === 403) {
          throw new Error(
            "Access denied. Your account may not have this product enabled. " +
              "Use earlycore_my_features to check your access, or contact your admin."
          );
        }
        if (isRetryable && response.status >= 500 && attempt < retries) {
          lastError = new Error(
            `EarlyCore API error ${response.status}: ${text}`
          );
          await sleep(RETRY_DELAY_MS * (attempt + 1));
          continue;
        }
        throw new Error(`EarlyCore API error ${response.status}: ${text}`);
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const text = await response.text();
        return { raw_response: text };
      }

      return response.json();
    } catch (error) {
      if (error instanceof ApiKeyError || error instanceof RateLimitError) {
        throw error;
      }
      lastError = error instanceof Error ? error : new Error(String(error));
      if (isRetryable && attempt < retries) {
        await sleep(RETRY_DELAY_MS * (attempt + 1));
        continue;
      }
    }
  }

  throw lastError ?? new Error("Request failed after retries");
}

/** Format a successful API response as MCP tool output. */
function formatResult(
  result: unknown
): { content: Array<{ type: "text"; text: string }> } {
  const text = JSON.stringify(result, null, 2);
  return { content: [{ type: "text" as const, text }] };
}

/** Format an error as MCP tool output with isError flag. */
function formatError(
  error: unknown
): { content: Array<{ type: "text"; text: string }>; isError: true } {
  const message = error instanceof Error ? error.message : "Unknown error";
  return {
    content: [{ type: "text" as const, text: message }],
    isError: true,
  };
}

// ─── Feature-Gated Tool Registry ────────────────────────────────────────────

interface FeaturesResponse {
  features: Record<string, boolean>;
  products: string[];
  is_authenticated: boolean;
}

type RegisteredTool = ReturnType<typeof server.tool>;

/**
 * Product-to-tool mapping. Each product gates a set of tool names.
 * Tools not listed here are always available (health_check, my_features).
 */
const PRODUCT_TOOLS: Record<string, string[]> = {
  redteam: [
    "earlycore_create_scan",
    "earlycore_get_scan",
    "earlycore_list_scans",
    "earlycore_get_scan_results",
    "earlycore_get_scan_summary",
  ],
  security: [
    "earlycore_create_alert",
    "earlycore_list_alerts",
    "earlycore_get_alert",
    "earlycore_update_alert",
    "earlycore_delete_alert",
    "earlycore_list_security_issues",
    "earlycore_security_issue_stats",
  ],
};

/** Map of tool name → RegisteredTool handle for enable/disable. */
const toolRegistry = new Map<string, RegisteredTool>();

/** Fetch the user's products and features from the API. */
async function fetchUserFeatures(): Promise<FeaturesResponse> {
  const result = (await apiRequest("GET", "/features/me")) as FeaturesResponse;
  return result;
}

/**
 * Enable/disable tools based on user's product access.
 * Returns the features response for display.
 */
function syncToolAccess(features: FeaturesResponse): void {
  const userProducts = new Set(features.products);

  for (const [product, toolNames] of Object.entries(PRODUCT_TOOLS)) {
    const hasProduct = userProducts.has(product);
    for (const toolName of toolNames) {
      const tool = toolRegistry.get(toolName);
      if (!tool) continue;
      if (hasProduct) {
        tool.enable();
      } else {
        tool.disable();
      }
    }
  }
}

// ─── Server Setup ───────────────────────────────────────────────────────────

const server = new McpServer({
  name: "earlycore",
  version: "1.0.0",
});

// ─── Always-On Tools ────────────────────────────────────────────────────────

server.tool(
  "earlycore_health_check",
  "Check EarlyCore API connectivity and health status",
  {},
  async () => {
    try {
      const { apiUrl } = getConfig();
      const url = new URL("/api/health/detailed", apiUrl).toString();
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10_000),
      });
      const contentType = response.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? await response.json().catch(() => ({}))
        : await response.text();

      if (!response.ok) {
        return formatError(
          new Error(
            `Health check failed with ${response.status}: ${
              typeof payload === "string" ? payload : JSON.stringify(payload)
            }`
          )
        );
      }

      return formatResult(
        typeof payload === "string" ? { raw_response: payload } : payload
      );
    } catch (error) {
      return formatError(error);
    }
  }
);

server.tool(
  "earlycore_my_features",
  "Check which EarlyCore products and features your account has access to. " +
    "Call this first to discover available tools. Also refreshes the tool list " +
    "if your access has changed.",
  {},
  async () => {
    try {
      const features = await fetchUserFeatures();
      syncToolAccess(features);

      const enabledProducts = features.products;
      const availableTools: string[] = [];
      for (const [product, toolNames] of Object.entries(PRODUCT_TOOLS)) {
        if (enabledProducts.includes(product)) {
          availableTools.push(...toolNames);
        }
      }

      return formatResult({
        products: enabledProducts,
        features: features.features,
        available_tools: availableTools,
        message:
          enabledProducts.length > 0
            ? `You have access to: ${enabledProducts.join(", ")}. ${availableTools.length} tools available.`
            : "No products enabled. Contact your admin to get access.",
      });
    } catch (error) {
      return formatError(error);
    }
  }
);

// ─── Redteam Tools (gated by "redteam" product) ────────────────────────────

toolRegistry.set(
  "earlycore_create_scan",
  server.tool(
    "earlycore_create_scan",
    "Create a new LLM security scan using a Promptfoo configuration. Requires: redteam product.",
    {
      config_content: z
        .record(z.unknown())
        .describe("Promptfoo configuration content as a JSON object (required)"),
      provider_config_id: z
        .string()
        .uuid()
        .optional()
        .describe("UUID of a saved provider configuration to use"),
      provider_type: z
        .string()
        .optional()
        .describe("Provider type (e.g. openai, anthropic, azure, bedrock)"),
      temp_credentials: z
        .record(z.unknown())
        .optional()
        .describe("One-time credentials for this scan as a JSON object"),
      is_org_visible: z
        .boolean()
        .default(false)
        .describe("Whether this scan is visible to the entire organization"),
    },
    async ({
      config_content,
      provider_config_id,
      provider_type,
      temp_credentials,
      is_org_visible,
    }) => {
      try {
        const body: Record<string, unknown> = {
          config_content,
          is_org_visible,
        };
        if (provider_config_id) body.provider_config_id = provider_config_id;
        if (provider_type) body.provider_type = provider_type;
        if (temp_credentials) body.temp_credentials = temp_credentials;

        const result = await apiRequest("POST", "/redteam/scan", body);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_get_scan",
  server.tool(
    "earlycore_get_scan",
    "Get full details of a scan by its UUID. Requires: redteam product.",
    {
      scan_uuid: z.string().uuid().describe("The scan UUID"),
    },
    async ({ scan_uuid }) => {
      try {
        const result = await apiRequest("GET", `/redteam/scan/${scan_uuid}`);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_list_scans",
  server.tool(
    "earlycore_list_scans",
    "List recent LLM security scans with optional filters. Requires: redteam product.",
    {
      status: z
        .enum(["pending", "running", "completed", "failed"])
        .optional()
        .describe("Filter by scan status"),
      scope: z
        .enum(["personal", "organization"])
        .default("personal")
        .describe("Scan scope: personal scans or organization-wide"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      items_per_page: z
        .number()
        .int()
        .min(1)
        .max(100)
        .default(10)
        .describe("Results per page"),
    },
    async ({ status, scope, page, items_per_page }) => {
      try {
        let path = `/redteam/scan?page=${page}&items_per_page=${items_per_page}&scope=${scope}`;
        if (status) path += `&status=${status}`;

        const result = await apiRequest("GET", path);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_get_scan_results",
  server.tool(
    "earlycore_get_scan_results",
    "Get individual test results from a completed scan (PASS/FAIL per probe). Requires: redteam product.",
    {
      scan_uuid: z
        .string()
        .uuid()
        .describe("The scan UUID to get results for"),
      status: z
        .enum(["PASS", "FAIL"])
        .optional()
        .describe("Filter by test result status: PASS or FAIL"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      items_per_page: z
        .number()
        .int()
        .min(1)
        .max(100)
        .default(50)
        .describe("Results per page (max 100)"),
    },
    async ({ scan_uuid, status, page, items_per_page }) => {
      try {
        let path = `/redteam/scan/${scan_uuid}/results?page=${page}&items_per_page=${items_per_page}`;
        if (status) path += `&status=${status}`;

        const result = await apiRequest("GET", path);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_get_scan_summary",
  server.tool(
    "earlycore_get_scan_summary",
    "Get a high-level summary of scan findings with severity counts. Requires: redteam product.",
    {
      scan_uuid: z
        .string()
        .uuid()
        .describe("The scan UUID to get summary for"),
    },
    async ({ scan_uuid }) => {
      try {
        const result = await apiRequest(
          "GET",
          `/redteam/scan/${scan_uuid}/summary`
        );
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

// ─── Security Tools (gated by "security" product) ──────────────────────────

toolRegistry.set(
  "earlycore_create_alert",
  server.tool(
    "earlycore_create_alert",
    "Create a new security monitoring alert with query conditions, priority, and notification channels. Requires: security product.",
    {
      name: z
        .string()
        .min(1)
        .max(255)
        .describe("Alert name (1-255 characters)"),
      query: z
        .record(z.unknown())
        .describe(
          "Structured query conditions as JSON. Must include at least one of: " +
            'tags (e.g. {"operator":"contains_any","values":["error"]}), ' +
            'metadata (array of conditions with path/operator/value), or ' +
            'raw_data (regex filter on raw trace data). ' +
            "See alert query schema for full details."
        ),
      priority: z
        .enum(["P0", "P1", "P2", "P3"])
        .describe(
          "Alert priority: P0 (critical, checks every 1min), P1 (high, 15min), P2 (medium, 60min), P3 (low, 120min)"
        ),
      condition: z
        .enum([
          "the query has any results",
          "the query returns more than X rows",
          "the query returns more than X% of baseline",
          "the query returns X or more rows",
          "the query returns exactly X rows",
          "the error rate exceeds X%",
          "the count exceeds X standard deviations from baseline",
        ])
        .describe("Trigger condition for the alert"),
      description: z
        .string()
        .max(1000)
        .optional()
        .describe("Optional description (max 1000 chars)"),
      category: z
        .enum([
          "DATA_BREACH",
          "DATA_EXFILTRATION",
          "POLICY_VIOLATION",
          "PRIVACY_VIOLATION",
          "SECURITY_INCIDENT",
          "PERFORMANCE",
          "CUSTOM",
        ])
        .optional()
        .describe("Alert category"),
      custom_category_name: z
        .string()
        .max(100)
        .optional()
        .describe("Custom category name (REQUIRED when category is 'CUSTOM')"),
      condition_value: z
        .number()
        .optional()
        .describe(
          "Threshold value for the condition (REQUIRED for all conditions except 'the query has any results')"
        ),
      channels: z
        .object({
          email: z
            .string()
            .max(255)
            .optional()
            .describe("Email address to notify"),
          slack: z
            .boolean()
            .optional()
            .describe("Enable Slack notifications via the organization's configured Slack integration"),
          teams: z
            .boolean()
            .optional()
            .describe("Enable Teams integration notification"),
        })
        .optional()
        .describe(
          "Notification channels: email (address), slack (boolean), teams (boolean)"
        ),
    },
    async ({
      name,
      query,
      priority,
      condition,
      description,
      category,
      custom_category_name,
      condition_value,
      channels,
    }) => {
      try {
        const body: Record<string, unknown> = {
          name,
          query,
          priority,
          condition,
        };
        if (description !== undefined) body.description = description;
        if (category !== undefined) body.category = category;
        if (custom_category_name !== undefined)
          body.custom_category_name = custom_category_name;
        if (condition_value !== undefined)
          body.condition_value = condition_value;
        if (channels !== undefined) body.channels = channels;

        const result = await apiRequest("POST", "/alerts", body);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_list_alerts",
  server.tool(
    "earlycore_list_alerts",
    "List security alerts from EarlyCore monitoring. Requires: security product.",
    {
      status: z
        .enum(["ACTIVE", "PAUSED", "INACTIVE"])
        .optional()
        .describe("Filter by alert status"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      items_per_page: z
        .number()
        .int()
        .min(1)
        .max(100)
        .default(20)
        .describe("Results per page"),
    },
    async ({ status, page, items_per_page }) => {
      try {
        let path = `/alerts?page=${page}&items_per_page=${items_per_page}`;
        if (status) path += `&status=${status}`;

        const result = await apiRequest("GET", path);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_get_alert",
  server.tool(
    "earlycore_get_alert",
    "Get full details of a specific alert by its ID. Requires: security product.",
    {
      alert_id: z.number().int().describe("The alert ID (integer)"),
    },
    async ({ alert_id }) => {
      try {
        const result = await apiRequest("GET", `/alerts/${alert_id}`);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_update_alert",
  server.tool(
    "earlycore_update_alert",
    "Update an alert (change status, name, priority, condition, query, channels, or other fields). Requires: security product.",
    {
      alert_id: z.number().int().describe("The alert ID (integer)"),
      name: z.string().min(1).max(255).optional().describe("New alert name"),
      description: z
        .string()
        .max(1000)
        .optional()
        .describe("New description"),
      query: z
        .record(z.unknown())
        .optional()
        .describe("New query conditions (JSON object)"),
      priority: z
        .enum(["P0", "P1", "P2", "P3"])
        .optional()
        .describe("New priority level"),
      condition: z
        .enum([
          "the query has any results",
          "the query returns more than X rows",
          "the query returns more than X% of baseline",
          "the query returns X or more rows",
          "the query returns exactly X rows",
          "the error rate exceeds X%",
          "the count exceeds X standard deviations from baseline",
        ])
        .optional()
        .describe("New trigger condition"),
      condition_value: z
        .number()
        .optional()
        .describe("New threshold value for the condition"),
      category: z
        .enum([
          "DATA_BREACH",
          "DATA_EXFILTRATION",
          "POLICY_VIOLATION",
          "PRIVACY_VIOLATION",
          "SECURITY_INCIDENT",
          "PERFORMANCE",
          "CUSTOM",
        ])
        .optional()
        .describe("New alert category"),
      custom_category_name: z
        .string()
        .max(100)
        .optional()
        .describe("New custom category name (only when category is CUSTOM)"),
      channels: z
        .object({
          email: z.string().max(255).optional(),
          slack: z
            .boolean()
            .optional()
            .describe("Enable/disable Slack notifications via org integration"),
          teams: z.boolean().optional(),
        })
        .optional()
        .describe(
          "Notification channels: email (address), slack (boolean), teams (boolean)"
        ),
      status: z
        .enum(["ACTIVE", "PAUSED", "INACTIVE"])
        .optional()
        .describe("New alert status"),
    },
    async ({
      alert_id,
      name,
      description,
      query,
      priority,
      condition,
      condition_value,
      category,
      custom_category_name,
      channels,
      status,
    }) => {
      try {
        const body: Record<string, unknown> = {};
        if (name !== undefined) body.name = name;
        if (description !== undefined) body.description = description;
        if (query !== undefined) body.query = query;
        if (priority !== undefined) body.priority = priority;
        if (condition !== undefined) body.condition = condition;
        if (condition_value !== undefined)
          body.condition_value = condition_value;
        if (category !== undefined) body.category = category;
        if (custom_category_name !== undefined)
          body.custom_category_name = custom_category_name;
        if (channels !== undefined) body.channels = channels;
        if (status !== undefined) body.status = status;
        if (Object.keys(body).length === 0) {
          return formatError(
            new Error("Provide at least one field to update.")
          );
        }

        const result = await apiRequest("PATCH", `/alerts/${alert_id}`, body);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_delete_alert",
  server.tool(
    "earlycore_delete_alert",
    "Delete (soft-delete) an alert by its ID. The alert will be marked as inactive and hidden. Requires: security product.",
    {
      alert_id: z.number().int().describe("The alert ID to delete (integer)"),
    },
    async ({ alert_id }) => {
      try {
        const result = await apiRequest("DELETE", `/alerts/${alert_id}`);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_list_security_issues",
  server.tool(
    "earlycore_list_security_issues",
    "List security issues tracked in EarlyCore. Requires: security product.",
    {
      severity: z
        .enum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"])
        .optional()
        .describe("Filter by severity"),
      status: z
        .enum([
          "OPEN",
          "IN_REVIEW",
          "RESOLVED",
          "FALSE_POSITIVE",
          "SUPPRESSED",
        ])
        .optional()
        .describe("Filter by issue status"),
      issue_type: z
        .string()
        .optional()
        .describe("Filter by issue type string"),
      include_suppressed: z
        .boolean()
        .default(false)
        .describe("Include SUPPRESSED issues in results"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      items_per_page: z
        .number()
        .int()
        .min(1)
        .max(100)
        .default(50)
        .describe("Results per page"),
    },
    async ({
      severity,
      status,
      issue_type,
      include_suppressed,
      page,
      items_per_page,
    }) => {
      try {
        let path = `/security-issues?page=${page}&items_per_page=${items_per_page}`;
        if (severity) path += `&severity=${severity}`;
        if (status) path += `&status=${status}`;
        if (issue_type)
          path += `&issue_type=${encodeURIComponent(issue_type)}`;
        if (include_suppressed) path += `&include_suppressed=true`;

        const result = await apiRequest("GET", path);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

toolRegistry.set(
  "earlycore_security_issue_stats",
  server.tool(
    "earlycore_security_issue_stats",
    "Get security issue statistics and severity trends. Requires: security product.",
    {
      days: z
        .number()
        .int()
        .min(1)
        .max(365)
        .default(30)
        .describe("Number of days to include in stats"),
      include_suppressed: z
        .boolean()
        .default(false)
        .describe("Include SUPPRESSED issues in statistics"),
    },
    async ({ days, include_suppressed }) => {
      try {
        let path = `/security-issues/stats?days=${days}`;
        if (include_suppressed) path += `&include_suppressed=true`;

        const result = await apiRequest("GET", path);
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  )
);

// ─── Startup ────────────────────────────────────────────────────────────────

/**
 * Attempt to fetch user features and sync tool access on startup.
 * If the API is unreachable, all gated tools stay enabled (fail-open)
 * so that 403 errors provide clear guidance.
 */
async function initializeToolAccess(): Promise<void> {
  try {
    const features = await fetchUserFeatures();
    syncToolAccess(features);
  } catch {
    // API unreachable or key not set — keep all tools enabled.
    // Users will get clear 403 messages if they lack access,
    // and can call earlycore_my_features later to refresh.
  }
}

async function main() {
  const transport = new StdioServerTransport();

  process.on("SIGINT", async () => {
    try {
      await server.close();
    } catch (err) {
      console.error("Error during shutdown:", err);
    }
    process.exit(0);
  });
  process.on("SIGTERM", async () => {
    try {
      await server.close();
    } catch (err) {
      console.error("Error during shutdown:", err);
    }
    process.exit(0);
  });

  await server.connect(transport);

  // Sync tool visibility after connection is established
  // (notifications require an active connection)
  await initializeToolAccess();
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
