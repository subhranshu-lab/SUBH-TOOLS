import Link from "next/link";
import { tools } from "@/data/tools";

export default function ToolCardGrid() {
  return (
    <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <li key={tool.slug} className="border-t border-line">
          <Link
            href={`/tools/${tool.slug}`}
            aria-label={`${tool.name}: ${tool.shortDescription}`}
            className="block h-full py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            <h3 className="font-heading text-lg font-semibold text-ink">
              {tool.name}
            </h3>
            <p className="mt-1 text-sm text-muted">{tool.shortDescription}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
