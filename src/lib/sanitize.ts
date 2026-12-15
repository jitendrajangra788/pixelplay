import "server-only";

import sanitizeHtml from "sanitize-html";

export function sanitizeContent(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "h2",
      "h3",
      "ul",
      "ol",
      "li",
      "a",
      "blockquote",
      "img",
      "video",
      "source",
      "iframe",
      "figure",
      "figcaption",
      "div",
      "span",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "class", "width", "height", "loading"],
      video: ["src", "controls", "playsinline", "class", "poster", "preload"],
      source: ["src", "type"],
      iframe: ["src", "allow", "allowfullscreen", "frameborder", "class", "title", "loading", "referrerpolicy"],
      figure: ["class"],
      figcaption: ["class"],
      div: ["class"],
      span: ["class"],
      p: ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }),
      img: (tagName, attribs) => {
        const src = attribs.src || "";
        // Allow same-origin uploads + absolute https images
        if (src.startsWith("/uploads/") || src.startsWith("/media/") || /^https?:\/\//i.test(src)) {
          return {
            tagName,
            attribs: {
              ...attribs,
              loading: attribs.loading || "lazy",
              alt: attribs.alt || "",
            },
          };
        }
        return { tagName: "span", attribs: {}, text: "" };
      },
    },
  }).trim();
}
