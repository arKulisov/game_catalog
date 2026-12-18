let page = null;
let selectedElement = null;
const editorClasses = new WeakMap();
const defaultStyles = {
    container: {
        base: {
            display: "flex",
            "flex-direction": "column",
            gap: "8px",
            width: "100%",
            "min-height": "900px",
            padding: "16px",
            "box-sizing": "border-box",
        },
    },
    text: {
        base: {
            display: "block",
            margin: "0",
            padding: "8px",
            "min-height": "24px",
            "box-sizing": "border-box",
            "font-family": "sans-serif",
            "font-size": "16px",
            "line-height": "1.4",
        },
    },
    img: {
        base: {
            display: "block",
            width: "200px",
            height: "150px",
            "box-sizing": "border-box",
            border: "1px dashed #c0c0c0",
            "object-fit": "cover",
        },
    },
    button: {
        base: {
            display: "inline-flex",
            "align-items": "center",
            "justify-content": "center",
            padding: "10px 20px",
            "min-width": "120px",
            "min-height": "40px",
            "box-sizing": "border-box",
            color: "#ffffff",
            "font-family": "sans-serif",
            "font-size": "14px",
            cursor: "pointer",
        },
    },
};
const mediaQueries = {
    laptop: "(max-width: 1200px)",
    tablet: "(max-width: 900px)",
    mobile: "(max-width: 600px)",
};
function applyStyles() {
    Object.entries(defaultStyles).forEach(([type, breakpoints]) => {
        Object.entries(breakpoints).forEach(([breakpoint, styles]) => {
            const css = Object.entries(styles)
                .map(([prop, value]) => `${prop}: ${value};`)
                .join(" ");
            if (breakpoint === "base") {
                previewStyle.textContent += `.${type} { ${css} }\n`;
            }
            else {
                const query = mediaQueries[breakpoint];
                previewStyle.textContent += `@media ${query} { .${type} { ${css} } }\n`;
            }
        });
    });
}
function checkChildren(element) {
    if (!element)
        return;
    const hasChildren = !!element.querySelector(":scope > :not(.editor-chrome)");
    element
        .querySelectorAll(":scope > .editor-chrome")
        .forEach((chrome) => {
        chrome.style.display = hasChildren ? "none" : "";
    });
}
function renderNode(id, parent) {
    const node = widgets[id];
    const tag = node.tag || "div";
    const element = doc.createElement(tag);
    const elementId = crypto.randomUUID();
    element.dataset.type = id;
    element.dataset.canHaveChildren = node.canHaveChildren ? "true" : "false";
    element.classList.add(id, `${id}__${elementId}`, "element");
    editorClasses.set(element, element.className);
    if (id === "text") {
        element.textContent = node.inspector.content.text?.default || "Текст";
    }
    if (node.canHaveChildren) {
        const addButton = doc.createElement("button");
        addButton.type = "button";
        addButton.classList.add("editor-add", "editor-chrome");
        addButton.dataset.editorUi = "true";
        addButton.setAttribute("aria-label", "Добавить элемент");
        addButton.textContent = "+";
        const label = doc.createElement("span");
        label.classList.add("editor-widget-label", "editor-chrome");
        label.dataset.editorUi = "true";
        label.textContent = node.label;
        element.append(addButton, label);
    }
    if (parent) {
        parent.appendChild(element);
    }
    else {
        page?.appendChild(element);
    }
    checkChildren(parent);
    activateElement(element);
    placeholder?.remove();
    widgetShadow?.remove();
    return element;
}
const FIELDS = {
    text: { type: "textarea", label: "Текст" },
    tag: { type: "select", label: "HTML-тег" },
    src: { type: "text", label: "URL изображения" },
    alt: { type: "text", label: "Альтернативный текст" },
    id: { type: "text", label: "ID" },
    class: { type: "text", label: "Классы" },
};
const COMMON_CONTENT_TEXT = {
    text: FIELDS.text,
    tag: FIELDS.tag,
};
const widgets = {
    container: {
        label: "Контейнер",
        tag: "div",
        canHaveChildren: true,
        inspector: {
            content: {
                id: FIELDS.id,
                class: FIELDS.class,
                text: FIELDS.text,
                tag: FIELDS.tag,
            },
            style: {
                display: { type: "text", label: "Display" },
                "flex-direction": { type: "text", label: "Flex направление" },
                gap: { type: "text", label: "Gap" },
                padding: { type: "text", label: "Padding" },
                "min-height": { type: "text", label: "Мин. высота" },
                background: { type: "text", label: "Фон" },
                border: { type: "text", label: "Граница" },
            },
        },
    },
    text: {
        label: "Текст",
        tag: "p",
        canHaveChildren: false,
        contentEditable: true,
        inspector: {
            content: {
                id: FIELDS.id,
                class: FIELDS.class,
                text: {
                    ...FIELDS.text,
                    default: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
                },
                tag: FIELDS.tag,
            },
            style: {
                "font-family": { type: "text", label: "Шрифт" },
                "font-size": { type: "text", label: "Размер шрифта" },
                "font-weight": { type: "text", label: "Жирность" },
                "line-height": { type: "text", label: "Межстрочный" },
                color: { type: "text", label: "Цвет" },
                "text-align": { type: "text", label: "Выравнивание" },
                padding: { type: "text", label: "Padding" },
            },
        },
    },
    img: {
        label: "Изображение",
        tag: "img",
        canHaveChildren: false,
        inspector: {
            content: {
                id: FIELDS.id,
                class: FIELDS.class,
                src: FIELDS.src,
                alt: FIELDS.alt,
            },
            style: {
                width: { type: "text", label: "Ширина" },
                height: { type: "text", label: "Высота" },
                "object-fit": { type: "text", label: "Object-fit" },
                "border-radius": { type: "text", label: "Скругление" },
                border: { type: "text", label: "Граница" },
                opacity: { type: "text", label: "Прозрачность" },
            },
        },
    },
    button: {
        label: "Кнопка",
        tag: "button",
        canHaveChildren: false,
        inspector: {
            content: {
                id: FIELDS.id,
                class: FIELDS.class,
                text: { ...FIELDS.text, default: "Кнопка" },
                tag: FIELDS.tag,
            },
            style: {
                display: { type: "text", label: "Display" },
                padding: { type: "text", label: "Padding" },
                background: { type: "text", label: "Фон" },
                color: { type: "text", label: "Цвет текста" },
                border: { type: "text", label: "Граница" },
                "border-radius": { type: "text", label: "Скругление" },
                "font-size": { type: "text", label: "Размер шрифта" },
            },
        },
    },
};
const widgetBar = document.querySelector(".sidebar__content");
document.addEventListener("DOMContentLoaded", () => {
    if (!widgetBar)
        return;
    Object.entries(widgets).forEach(([type, widget]) => {
        const widgetElement = document.createElement("div");
        widgetElement.classList.add("widget", "is-active");
        widgetElement.title = widget.label;
        widgetElement.dataset.id = type;
        widgetBar.appendChild(widgetElement);
    });
});
const preview = document.querySelector("#preview");
let doc = null;
let placeholder = null;
let previewStyle = null;
preview?.addEventListener("load", () => {
    doc = preview?.contentDocument;
    if (!doc)
        return;
    const previewWindow = doc.defaultView;
    if (!previewWindow)
        return;
    placeholder = doc.querySelector(".editor__placeholder") ?? null;
    previewStyle = doc.head.querySelector("style");
    if (!placeholder)
        return;
    page = doc.querySelector("#page");
    applyStyles();
    doc.addEventListener("pointerdown", (e) => {
        if (!(e.target instanceof previewWindow.HTMLElement))
            return;
        if (e.target.closest("[data-editor-ui]"))
            return;
        const clickedElement = e.target.closest(".element");
        if (clickedElement === selectedElement)
            return;
        if (selectedElement)
            deactivateElement(selectedElement);
        selectedElement = clickedElement;
        if (selectedElement)
            activateElement(selectedElement);
    });
    doc.addEventListener("input", (e) => {
        if (!(e.target instanceof previewWindow.HTMLElement))
            return;
        const element = e.target.closest(".element[data-type='text']");
        if (!element)
            return;
        const textArea = document.querySelector('.inspector__panel[data-tab="content"] textarea');
        if (!textArea)
            return;
        textArea.value = element.textContent ?? "";
    });
    doc.addEventListener("contextmenu", (e) => {
        const target = e.target;
        if (!(target instanceof previewWindow.HTMLElement))
            return;
        const element = target.closest(".element");
        if (!element)
            return;
        e.preventDefault();
        showCustomWindow(element, e.clientX, e.clientY);
    });
});
function showCustomWindow(element, x, y) {
    if (!doc)
        return;
    const customWindow = doc.createElement("div");
    customWindow.classList.add("custom-context-menu");
    customWindow.style.position = "fixed";
    customWindow.style.left = `${x}px`;
    customWindow.style.top = `${y}px`;
    customWindow.style.backgroundColor = "#fff";
    customWindow.style.border = "1px solid #ccc";
    customWindow.style.padding = "10px";
    customWindow.style.zIndex = "1000";
    doc.body.appendChild(customWindow);
    const deleteButton = doc.createElement("button");
    deleteButton.textContent = "Удалить элемент";
    customWindow.appendChild(deleteButton);
    deleteButton.addEventListener("click", () => {
        element.remove();
        customWindow.remove();
        if (selectedElement === element)
            selectedElement = null;
        checkChildren(element.parentElement);
    });
}
function activateElement(element) {
    selectedElement = element;
    element.classList.add("active__element");
    const type = element.dataset.type;
    if (type && widgets[type].contentEditable) {
        element.contentEditable = "plaintext-only";
        element.focus();
        createCaret(element);
    }
    orchestrateInspector(element);
}
function deactivateElement(element) {
    if (selectedElement === element)
        selectedElement = null;
    element.classList.remove("active__element");
    const type = element.dataset.type;
    if (type && widgets[type].contentEditable) {
        element.contentEditable = "false";
        element.blur();
    }
}
function createCaret(element) {
    const r = doc?.createRange();
    r?.selectNodeContents(element);
    r?.collapse(false);
    const sel = doc?.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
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
let widgetShadow = null;
let offsetX = 0;
let offsetY = 0;
let currX = 0;
let currY = 0;
let widgetWdth = 0;
let widgetHght = 0;
widgetBar?.addEventListener("pointerdown", (e) => {
    if (!(e.target instanceof HTMLElement))
        return;
    const widget = e.target.closest(".widget");
    if (!widget)
        return;
    if (!(widget instanceof HTMLElement))
        return;
    let clone = widget.cloneNode(true);
    if (!(clone instanceof HTMLElement))
        return;
    widgetShadow = clone;
    widgetShadow.classList.add("widget__shadow", "is-active");
    widget.classList.remove("is-active");
    widget.classList.add("not-active");
    if (!(widgetShadow instanceof HTMLElement))
        return;
    document.body.append(widgetShadow);
    widgetShadow.classList.add("widget__shadow");
    const rect = widget.getBoundingClientRect();
    widgetWdth = rect.width;
    widgetHght = rect.height;
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    coordinateClone(e);
    if (preview)
        preview.style.pointerEvents = "none";
    draggable = true;
});
document.addEventListener("pointermove", (e) => {
    if (!draggable)
        return;
    if (!(widgetShadow instanceof HTMLElement))
        return;
    coordinateClone(e);
    if (!preview)
        return;
    if (!doc)
        return;
    const rect = preview.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const el = doc.elementFromPoint(x, y);
    const isOver = !!el?.closest(".editor__placeholder");
    placeholder?.classList.toggle("is-over", isOver);
});
function coordinateClone(e) {
    if (!(widgetShadow instanceof HTMLElement))
        return;
    currX = e.clientX - offsetX;
    currY = e.clientY - offsetY;
    widgetShadow.style.left = currX + "px";
    widgetShadow.style.top = currY + "px";
    widgetShadow.style.width = widgetWdth + "px";
    widgetShadow.style.height = widgetHght + "px";
}
document.addEventListener("pointerup", (e) => {
    if (!draggable)
        return;
    if (!(e.target instanceof HTMLElement))
        return;
    if (!(widgetShadow instanceof HTMLElement))
        return;
    const id = widgetShadow.dataset.id;
    if (!id)
        return;
    if (!(id in widgets))
        return;
    const rect = preview.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const el = doc.elementFromPoint(x, y);
    if (!el)
        return;
    const parent = el.closest("[data-can-have-children='true']");
    renderNode(id, parent);
    if (preview) {
        preview.style.pointerEvents = "auto";
    }
    const widget = document.querySelector(".not-active");
    widgetShadow.classList.remove("widget__shadow", "is-active");
    widget?.classList.remove("not-active");
    widget?.classList.add("is-active");
    draggable = false;
});
const tabs = document.querySelector(".inspector__tabs");
tabs?.addEventListener("click", (e) => {
    if (!(e.target instanceof HTMLElement))
        return;
    const tab = e.target.closest(".inspector__tab");
    if (!tab)
        return;
    const tabId = tab.dataset.tab;
    if (!tabId)
        return;
    const tabContent = document.querySelector(`.inspector__panel[data-tab="${tabId}"]`);
    tabs.querySelectorAll(".inspector__tab").forEach(t => t.classList.remove("inspector__tab--active"));
    tab.classList.add("inspector__tab--active");
    document
        .querySelectorAll(".inspector__panel--active")
        .forEach((el) => {
        el.classList.remove("inspector__panel--active");
    });
    tabContent?.classList.add("inspector__panel--active");
    if (selectedElement) {
        orchestrateInspector(selectedElement);
    }
});
const workspace = document.querySelector(".workspace");
document.addEventListener("click", (e) => {
    if (!(e.target instanceof Element))
        return;
    const closeBtn = e.target.closest(".sidebar__close");
    if (!closeBtn)
        return;
    workspace?.classList.toggle("is-closed");
});
function renderContentFields(element, schema, panel) {
    Object.entries(schema).forEach(([name, field]) => {
        const label = document.createElement("label");
        label.className = "inspector__label";
        label.textContent = field.label;
        let control;
        if (field.type === "textarea") {
            control = document.createElement("textarea");
            control.className = "inspector__textarea";
            control.value = element.textContent ?? "";
        }
        else {
            control = document.createElement("input");
            control.type = "text";
            control.className = "inspector__input";
            control.value =
                name === "id"
                    ? element.id
                    : name === "class"
                        ? element.dataset.userClasses ?? ""
                        : element.textContent ?? "";
        }
        control.dataset.field = name;
        if (name === "id" || name === "class") {
            control.addEventListener("blur", () => {
                writeContentAttribute(element, name, control.value);
            });
        }
        panel.append(label, control);
    });
}
function writeContentAttribute(element, field, value) {
    if (field === "id") {
        element.id = value;
    }
    else if (field === "class") {
        element.dataset.userClasses = value;
        element.className = `${editorClasses.get(element)} ${element === selectedElement ? "active__element" : ""} ${value.replaceAll(",", " ")}`.trim();
    }
}
function renderStyleFields(element, schema, panel) {
    Object.entries(schema).forEach(([name, field]) => {
        const label = document.createElement("label");
        label.className = "inspector__label";
        label.textContent = field.label;
        const input = document.createElement("input");
        input.type = "text";
        input.className = "inspector__input";
        input.dataset.field = name;
        input.value = getComputedStyle(element).getPropertyValue(name).trim();
        input.addEventListener("input", () => {
            element.style.setProperty(name, input.value);
        });
        panel.append(label, input);
    });
}
function orchestrateInspector(element) {
    const type = element.dataset.type;
    if (!type)
        return;
    const panel = document.querySelector('.inspector__panel--active');
    if (!panel)
        return;
    panel.innerHTML = "";
    const tab = panel.dataset.tab;
    if (!tab)
        return;
    const schema = widgets[type].inspector[tab];
    switch (tab) {
        case "content":
            renderContentFields(element, schema, panel);
            break;
        case "style":
            renderStyleFields(element, schema, panel);
            break;
    }
}
const inspectorPanel = document.querySelector(".inspector__panel[data-tab='content']");
inspectorPanel?.addEventListener("input", (e) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement))
        return;
    if (!selectedElement)
        return;
    const textArea = e.target.closest(".inspector__textarea");
    if (!textArea)
        return;
    selectedElement.textContent = textArea.value;
});
export {};
//# sourceMappingURL=script.js.map