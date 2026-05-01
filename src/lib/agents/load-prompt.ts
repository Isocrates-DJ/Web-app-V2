import { readFile } from "node:fs/promises";
import path from "node:path";
import type { AgentConfig } from "./index";

const promptCache = new Map<string, string>();

export async function loadAgentSystemPrompt(agent: AgentConfig): Promise<string> {
  const cached = promptCache.get(agent.slug);
  if (cached) return cached;
  const filePath = path.join(process.cwd(), "src", "lib", "agents", "prompts", agent.promptFile);
  const content = await readFile(filePath, "utf8");
  promptCache.set(agent.slug, content);
  return content;
}
