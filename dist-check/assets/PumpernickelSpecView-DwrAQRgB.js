import{r as c}from"./markdown-CekMMTpg.js";import{_ as p,c as m,a as e,d as u,e as h,t as i,u as n,j as f,i as g,l as y,b as v}from"./index-DGvbQVOD.js";const o=`# EIRE file format specification
**Version:** 1.0  
**Status:** initial implementation specification  
**Application:** Pumpernickel Studio

## 1. Purpose

EIRE is a self-contained multimedia document format. It supports flowing documents, free-positioned canvases, and slide-based documents. A document can combine text, images, audio, video, tables, code snippets, links, buttons, and future element types.

The \`.eire\` file is a ZIP archive with a required EIRE media-type marker. ZIP is the container, not the document model. The document model is JSON and its assets are stored as ordinary files inside the archive.

## 2. File identification

- Extension: \`.eire\`
- Media type: \`application/vnd.eire\`
- Required first archive entry: \`mimetype\`
- \`mimetype\` contents: exactly \`application/vnd.eire\` encoded as UTF-8, no byte-order mark and no trailing newline.
- Container: ZIP archive.

The \`mimetype\` entry MUST be the first local-file entry and MUST use ZIP method 0 (stored/uncompressed). Readers MUST verify the marker before treating an archive as EIRE.

## 3. Package layout

A minimal EIRE 1.0 package:

\`\`\`text
document.eire
├── mimetype
├── manifest.json
├── document.json
├── assets/
│   ├── images/
│   ├── audio/
│   ├── video/
│   └── other/
└── thumbnails/
    └── preview.png
\`\`\`

Required entries:
- \`mimetype\`
- \`manifest.json\`
- \`document.json\`

Optional entries:
- \`assets/**\`
- \`thumbnails/preview.png\`
- \`metadata/**\` for future standardized metadata.

Asset paths are relative to the package root, use forward slashes, and MUST NOT contain \`..\`, drive letters, or absolute paths.

## 4. manifest.json

UTF-8 JSON object. Required fields:

| Field | Type | Meaning |
|---|---|---|
| \`format\` | string | Exactly \`eire\` |
| \`format_version\` | string | EIRE package version, initially \`1.0\` |
| \`application\` | string | Application that created the package |
| \`document\` | string | Path to the main document model; \`document.json\` in 1.0 |

Optional fields:
- \`created\`: ISO 8601 timestamp
- \`modified\`: ISO 8601 timestamp
- \`generator_version\`: application version
- \`thumbnail\`: package-relative thumbnail path.

Unknown manifest fields MUST be ignored by readers and SHOULD be preserved by editors.

## 5. document.json

The document model is a UTF-8 JSON object. EIRE 1.0 requires:

\`\`\`json
{
  "id": "document-id",
  "title": "untitled document",
  "layout": "flow",
  "theme": {
    "background": "#f8f8f6",
    "foreground": "#111111"
  },
  "created": "2026-12-14T12:00:00.000Z",
  "modified": "2026-12-14T12:00:00.000Z",
  "pages": [
    {
      "id": "page-id",
      "name": "page 1",
      "elements": []
    }
  ]
}
\`\`\`

\`layout\` MUST be one of:
- \`flow\`: elements are arranged in document order and flow vertically.
- \`canvas\`: elements have explicit positions and dimensions.
- \`slides\`: each page is a slide; elements have explicit positions and dimensions.

A document MUST contain at least one page. Page order in \`pages\` is significant.

## 6. Elements

Each element is an object with:
- \`id\`: unique string within the document.
- \`type\`: element type identifier.
- type-specific properties.

Standard 1.0 element types:

| Type | Required / recommended properties | Meaning |
|---|---|---|
| \`heading\` | \`text\`, optional \`size\` | Heading text |
| \`paragraph\` | \`text\`, optional \`size\` | Paragraph text |
| \`quote\` | \`text\` | Block quotation |
| \`image\` | \`asset\`, optional \`alt\`, \`width\` | Image resource |
| \`audio\` | \`asset\` | Audio resource |
| \`video\` | \`asset\` | Video resource |
| \`divider\` | none | Horizontal divider |
| \`button\` | \`text\`, optional \`url\` | Link-style button |
| \`table\` | \`rows\` (array of arrays) | Simple table |
| \`code\` | \`text\` | Non-executing code display |
| \`callout\` | \`text\` | Highlighted text panel |

Common optional presentation properties:
- \`align\`: \`left\`, \`center\`, or \`right\`.
- \`x\`, \`y\`: position in CSS-pixel-like logical units for \`canvas\` and \`slides\`.
- \`width\`: preferred width in logical units.
- \`size\`: preferred font size in logical units.

Readers MUST ignore unknown element properties. Readers that encounter an unknown \`type\` SHOULD preserve it when editing and MAY show a placeholder.

## 7. Assets

An element's \`asset\` property references a package-relative path, for example \`assets/images/1-photo.png\`. The referenced entry MUST exist for the element to be fully rendered.

Assets are stored in their original byte representation. The element type and media metadata determine how an asset is presented. A reader MUST treat asset contents as data and MUST NOT execute them.

## 8. Layout and rendering

Flow layout uses the order of elements in each page. Canvas and slide layouts use each element's \`x\`, \`y\`, and optional \`width\` properties. Coordinates are logical document units; applications may scale them for display.

EIRE does not mandate exact fonts, margins, or visual styling. Applications SHOULD respect theme values and element properties while providing safe fallbacks.

## 9. Links and active content

Version 1.0 supports ordinary hyperlinks through \`button.url\`. Applications SHOULD open external links only after an explicit user action. Version 1.0 does not define scripts, macros, plug-ins, or executable document code. Readers MUST NOT execute code-like text elements.

## 10. Compatibility and versioning

- Readers MUST reject unsupported major format versions.
- Minor versions are intended for backward-compatible additions.
- Readers MUST ignore unknown optional fields.
- Editors SHOULD preserve unknown fields and unknown elements when saving.
- Incompatible structural changes require a new major version.

## 11. Security and robustness

Readers MUST:
- validate the \`mimetype\` marker and required package entries;
- validate JSON types and required fields;
- reject path traversal and absolute asset paths;
- impose reasonable archive, asset, and metadata size limits;
- avoid extracting archive entries directly to arbitrary filesystem paths;
- treat all document text and assets as untrusted content;
- never execute embedded scripts or code.

Version 1.0 does not define encryption, digital signatures, or package integrity hashes. Applications SHOULD warn users before opening externally supplied documents.

## 12. Current prototype conformance notes

Pumpernickel Studio prototype 0.1 writes ZIP entries using the stored method (no compression), places \`mimetype\` first, and supports text, images, audio, video, and basic layout elements. Its reader also attempts ZIP deflate decompression when the browser supports \`DecompressionStream("deflate-raw")\`.

The prototype is an early editor, not yet a complete standards-conforming reader: preservation of unknown fields/elements, robust archive limits, thumbnail generation, font embedding, and richer media controls remain planned.
`,b={class:"spec"},k={class:"back"},w={class:"intro"},x=["innerHTML"],S={__name:"PumpernickelSpecView",setup(T){const{t}=g(),r=c(o);function d(){const s=URL.createObjectURL(new Blob([o],{type:"text/markdown"})),a=document.createElement("a");a.href=s,a.download="EIRE_SPEC_1.0.md",a.click(),window.setTimeout(()=>URL.revokeObjectURL(s),1200)}return(s,a)=>{const l=f("RouterLink");return y(),m("main",b,[e("p",k,[u(l,{to:"/pumpernickel"},{default:h(()=>[v(i(n(t)("pumpernickel.specBack")),1)]),_:1})]),e("h1",null,i(n(t)("pumpernickel.specTitle")),1),e("p",w,i(n(t)("pumpernickel.specIntro")),1),e("button",{class:"button download",type:"button",onClick:d},i(n(t)("pumpernickel.specDownload")),1),e("article",{class:"prose",innerHTML:n(r)},null,8,x)])}}},E=p(S,[["__scopeId","data-v-124194a4"]]);export{E as default};
