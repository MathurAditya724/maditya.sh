import type { Element, Root } from "hast";
import { SKIP, visit } from "unist-util-visit";

export function rehypeArticle() {
  return (tree: Root) => {
    let tableCount = 0;
    visit(tree, "element", (node, index, parent) => {
      if (index === undefined || !parent) return;
      if (
        node.tagName !== "img" ||
        (parent.type === "element" && parent.tagName === "a")
      )
        return;
      const src = node.properties.src;
      if (typeof src !== "string") return;
      const alt = String(node.properties.alt || "Image");
      node.properties.loading = "lazy";
      node.properties.decoding = "async";
      parent.children[index] = {
        type: "element",
        tagName: "a",
        properties: {
          className: ["article-image"],
          href: src,
          "data-image-preview": "",
          ariaLabel: `Expand image: ${alt}`,
        },
        children: [
          node,
          {
            type: "element",
            tagName: "span",
            properties: { className: ["image-expand"], ariaHidden: "true" },
            children: [{ type: "text", value: "Expand ↗" }],
          },
        ],
      };
      return SKIP;
    });
    visit(tree, "element", (node, index, parent) => {
      if (index === undefined || !parent) return;
      if (node.tagName === "table") {
        const scrollArea: Element = {
          type: "element",
          tagName: "div",
          properties: {
            className: ["table-scroll"],
            role: "region",
            tabIndex: 0,
            ariaLabel: `Table ${++tableCount}, scroll horizontally for more columns`,
          },
          children: [node],
        };
        parent.children[index] = {
          type: "element",
          tagName: "div",
          properties: { className: ["article-table"] },
          children: [
            scrollArea,
            {
              type: "element",
              tagName: "p",
              properties: { className: ["table-hint"], ariaHidden: "true" },
              children: [
                {
                  type: "text",
                  value: "Scroll horizontally to see all columns →",
                },
              ],
            },
          ],
        };
        return SKIP;
      }
    });
  };
}
