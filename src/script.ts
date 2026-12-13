type NodeType = "container" | "text" | "img" | "button";
type Breakpoint = "base" | "laptop" | "tablet" | "mobile";

type CSSProps = Record<string, string>;

interface PageNode {
  id: string;
  type: NodeType;
  props: Record<string, string | number>;
  styles: Partial<Record<Breakpoint, CSSProps>>;
  children: Array<PageNode>;
}
let page: HTMLElement | null = null;

const defaultStyles: Record<NodeType, Partial<Record<Breakpoint, CSSProps>>> = {
  "container": {
    "base": {
      "display": "flex",
      "flex-direction": "column",
      "gap": "8px",
      "width": "100%",
      "min-height": "900px",
      "padding": "16px",
      "box-sizing": "border-box",
    },
  },
  "text": {
    "base": {
      "display": "block",
      "margin": "0",
      "padding": "8px",
      "min-height": "24px",
      "box-sizing": "border-box",
      "font-family": "sans-serif",
      "font-size": "16px",
      "line-height": "1.4",
    },
  },
  "img": {
    "base": {
      "display": "block",
      "width": "200px",
      "height": "150px",
      "box-sizing": "border-box",
      "border": "1px dashed #c0c0c0",
      "object-fit": "cover",
    },
  },
  "button": {
    "base": {
      "display": "inline-flex",
      "align-items": "center",
      "justify-content": "center",
      "padding": "10px 20px",
      "min-width": "120px",
      "min-height": "40px",
      "box-sizing": "border-box",
      "color": "#ffffff",
      "font-family": "sans-serif",
      "font-size": "14px",
      "cursor": "pointer",
    },
  },
};

const mediaQueries = {
  laptop: "(max-width: 1200px)",
  tablet: "(max-width: 900px)",
  mobile: "(max-width: 600px)",
} as const;

function applyStyles() {
  Object.entries(defaultStyles).forEach(([type, breakpoints]) => {
    Object.entries(breakpoints).forEach(([breakpoint, styles]) => {
      const css = Object.entries(styles)
        .map(([prop, value]) => `${prop}: ${value};`)
        .join(" ");

      if (breakpoint === "base") {
        previewStyle!.textContent += `.${type} { ${css} }\n`;
      } else {
        const query = mediaQueries[breakpoint as keyof typeof mediaQueries];
        previewStyle!.textContent += `@media ${query} { .${type} { ${css} } }\n`;
      }
    })
  })
}

function checkChildren(element: HTMLElement | null) {
  if (!element) return;
  const hasChildren = !!element.querySelector(":scope > :not(.editor-chrome)");
  element.querySelectorAll<HTMLElement>(":scope > .editor-chrome").forEach(chrome => {
    chrome.style.display = hasChildren ? "none" : "";
  });
}
function renderNode(id: NodeType, parent: HTMLElement | null): HTMLElement {
  const node = widgets[id as keyof typeof widgets];
  const tag = node.tag || "div";
  const element: HTMLElement = doc!.createElement(tag);

  const elementId = crypto.randomUUID();
  element.dataset.type = id;
  element.dataset.canHaveChildren = node.canHaveChildren ? "true" : "false";
  element.classList.add(id, `${id}__${elementId}`, "element");
  if (id === 'text') {
    element.textContent = node.inspector.text?.default || "Текст";
  }
  if (node.canHaveChildren) {
    const addButton = doc!.createElement("button");
    addButton.type = "button";
    addButton.classList.add("editor-add", "editor-chrome");
    addButton.dataset.editorUi = "true";
    addButton.setAttribute("aria-label", "Добавить элемент");
    addButton.textContent = "+";

    const label = doc!.createElement("span");
    label.classList.add("editor-widget-label", "editor-chrome");
    label.dataset.editorUi = "true";
    label.textContent = node.label;

    element.append(addButton, label);
  }
  if (parent) {
    parent.appendChild(element);
  } else {
    page?.appendChild(element);
  }
  checkChildren(parent);
  activateElement(element);
  placeholder?.remove();
  widgetShadow?.remove();
  return element;
}


type FieldType = "text" | "textarea" | "select";

type FieldDef = {
  type: FieldType;
  label: string;
  default?: string;
};

type WidgetDef = {
  label: string;
  tag?: string;
  canHaveChildren: boolean;
  contentEditable?: boolean;
  inspector: Record<string, FieldDef>;
};

const FIELDS = {
  text: { type: "textarea", label: "Текст" },
  tag: { type: "select", label: "HTML-тег" },
  src: { type: "text", label: "URL изображения" },
  alt: { type: "text", label: "Альтернативный текст" },
} as const;

const widgets: Record<NodeType, WidgetDef> = {
  container: {
    label: "Контейнер",
    tag: "div",
    canHaveChildren: true,
    inspector: {
      text: FIELDS.text,
      tag: FIELDS.tag,
    },
  },
  text: {
    label: "Текст",
    tag: "p",
    canHaveChildren: false,
    contentEditable: true,
    inspector: {
      text: { ...FIELDS.text, default: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua." },
      tag: FIELDS.tag,
    },
  },
  img: {
    label: "Изображение",
    tag: "img",
    canHaveChildren: false,
    inspector: {
      src: FIELDS.src,
      alt: FIELDS.alt,
    },
  },
  button: {
    label: "Кнопка",
    tag: "button",
    canHaveChildren: false,
    inspector: {
      text: FIELDS.text,
      tag: FIELDS.tag,
    },
  },
};


const widgetBar = document.querySelector<HTMLElement>(".sidebar__content");
document.addEventListener("DOMContentLoaded", () => {
  if (!widgetBar) return;
  Object.entries(widgets).forEach(([type, widget]) => {
    const widgetElement = document.createElement("div");
    widgetElement.classList.add("widget", "is-active");
    widgetElement.title = widget.label;
    widgetElement.dataset.id = type;
    widgetBar.appendChild(widgetElement);
  });
});



const preview = document.querySelector<HTMLIFrameElement>("#preview");
let doc: Document | null = null;
let placeholder: Element | null = null;
let previewStyle: HTMLStyleElement | null = null;

preview?.addEventListener("load", () => {

  doc = preview?.contentDocument;
  if (!doc) return;
  const previewWindow = doc.defaultView;
  if (!previewWindow) return;
  placeholder = doc.querySelector<Element>(".editor__placeholder") ?? null;
  previewStyle = doc.head.querySelector('style');
  if (!placeholder) return;
  page = doc.querySelector<HTMLElement>("#page");
  applyStyles();

  doc.addEventListener("pointerdown", (e: PointerEvent) => {
  if (!(e.target instanceof previewWindow.HTMLElement)) return;
  if (e.target.closest("[data-editor-ui]")) return;

  const clickedElement = e.target.closest<HTMLElement>(".element");
  const activeElement = doc!.querySelector<HTMLElement>(".active__element");

  if (clickedElement === activeElement) return;

  if (activeElement) deactivateElement(activeElement);
  if (clickedElement) activateElement(clickedElement);
});
});

function activateElement(element: HTMLElement): void {
  element.classList.add("active__element");
  const type = element.dataset.type as NodeType | undefined;
  if (type && widgets[type].contentEditable) {
    element.contentEditable = "plaintext-only";
    element.focus();
    createCaret(element);
  }
}

function deactivateElement(element: HTMLElement): void {
  element.classList.remove("active__element");
  const type = element.dataset.type as NodeType | undefined;
  if (type && widgets[type].contentEditable) {
    element.contentEditable = "false";
    element.blur();
  }
}

function createCaret(element: HTMLElement): void {
  const r = doc?.createRange();
  r?.selectNodeContents(element);
  r?.collapse(false);
  const sel = doc?.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r!);
}

if (preview instanceof HTMLIFrameElement) {
  preview.srcdoc = `
  <!DOCTYPE html>
  <html>
    <head>
      <link rel="stylesheet" href="./editor-preview.css">
      <style>body { margin: 0; padding: 50px 250px}</style>
    </head>
    <body>
    <main id="page" class="container" data-can-have-children="true">
      <div class="editor__placeholder"></div>
    </main>
    </body>
  </html>
`;
}


let draggable = false;
let widgetShadow: HTMLElement | null = null;

let offsetX = 0;
let offsetY = 0;
let currX = 0;
let currY = 0;
let widgetWdth = 0;
let widgetHght = 0;

widgetBar?.addEventListener("pointerdown", (e: PointerEvent) => {
  if (!(e.target instanceof HTMLElement)) return;
  const widget = e.target.closest(".widget");
  if (!widget) return;
  if (!(widget instanceof HTMLElement)) return;
  let clone = widget.cloneNode(true);

  if (!(clone instanceof HTMLElement)) return;
  widgetShadow = clone;
  widgetShadow.classList.add("widget__shadow", "is-active");
  widget.classList.remove("is-active");
  widget.classList.add("not-active");

  if (!(widgetShadow instanceof HTMLElement)) return;
  document.body.append(widgetShadow);
  widgetShadow.classList.add("widget__shadow");

  const rect = widget.getBoundingClientRect();
  widgetWdth = rect.width;
  widgetHght = rect.height;

  offsetX = e.clientX - rect.left;
  offsetY = e.clientY - rect.top;

  coordinateClone(e);
  if (preview) preview.style.pointerEvents = "none";
  draggable = true;
});

document.addEventListener("pointermove", (e: PointerEvent) => {
  if (!draggable) return;
  if (!(widgetShadow instanceof HTMLElement)) return;
  coordinateClone(e);

  if (!preview) return;
  if (!doc) return;

  const rect = preview.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const el = doc.elementFromPoint(x, y);
  const isOver = !!el?.closest(".editor__placeholder");

  placeholder?.classList.toggle("is-over", isOver);
});

function coordinateClone(e: PointerEvent) {
  if (!(widgetShadow instanceof HTMLElement)) return;
  currX = e.clientX - offsetX;
  currY = e.clientY - offsetY;
  widgetShadow.style.left = currX + "px";
  widgetShadow.style.top = currY + "px";
  widgetShadow.style.width = widgetWdth + "px";
  widgetShadow.style.height = widgetHght + "px";
}
document.addEventListener("pointerup", (e: PointerEvent) => {
  if (!draggable) return;
  if (!(e.target instanceof HTMLElement)) return;
  if (!(widgetShadow instanceof HTMLElement)) return;

  const id = widgetShadow.dataset.id;
  if (!id) return;
  if (!(id in widgets)) return;

  const rect = preview!.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const el = doc!.elementFromPoint(x, y);
  if (!el) return;
  const parent = el.closest<HTMLElement>("[data-can-have-children='true']");

  renderNode(id as NodeType, parent);
  if (preview) {
    preview.style.pointerEvents = "auto"
  };
  const widget = document.querySelector('.not-active');
  widgetShadow.classList.remove("widget__shadow", "is-active");
  widget?.classList.remove("not-active");
  widget?.classList.add("is-active");
  draggable = false;
});

const tabs = document.querySelector<HTMLElement>(".inspector__tabs");
tabs?.addEventListener("click", (e: MouseEvent) => {
  if (!(e.target instanceof HTMLElement)) return;
  const tab = e.target.closest<HTMLElement>(".inspector__tab");
  if (!tab) return;
  const tabId = tab.dataset.tab;
  if (!tabId) return;

  const tabContent = document.querySelector<HTMLElement>(`.inspector__panel[data-tab="${tabId}"]`);
  tab.classList.toggle("inspector__tab--active");
  document.querySelectorAll<HTMLElement>(".inspector__panel--active").forEach(el => {
    el.classList.remove("inspector__panel--active")
  })
  tabContent?.classList.toggle("inspector__panel--active");
})

const workspace = document.querySelector<HTMLElement>('.workspace');
document.addEventListener('click', (e: MouseEvent) => {
  if (!(e.target instanceof Element)) return;
  const closeBtn = e.target.closest<HTMLElement>('.sidebar__close');
  if (!closeBtn) return;
  workspace?.classList.toggle('is-closed')
})