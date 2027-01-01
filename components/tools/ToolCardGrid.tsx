import Link from "next/link";
import { tools } from "@/data/tools";

export default function ToolCardGrid() {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <li key={tool.slug}>
          <Link
            href={`/tools/${tool.slug}`}
            aria-label={`${tool.name}: ${tool.shortDescription}`}
            className="flex h-full flex-col rounded-[20px] border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-sage"
          >
            <h3 className="font-heading text-2xl font-medium leading-tight tracking-tight text-ink">
              {tool.name}
            </h3>
            <p className="mt-2 text-[15px] text-muted">{tool.shortDescription}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
