import { useEffect, useRef } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import "./bodyEditor.scss";

/**
 * Rich text for an HTML body (blog body*). The API keeps only some tags (doc "Ümumi
 * qaydalar", Bölmə 5 "body* serverdə təmizlənir"), so the toolbar offers h2–h4, bold,
 * italic, underline, lists, quote and links: no colour, background, font, code or image.
 * `FORMATS` also limits what a paste keeps.
 *
 * Uncontrolled: `value` is read when the editor mounts (give it a new `key` to load
 * another text). `onChange` gets editor.getSemanticHTML() with plain spaces (the doc's
 * advice: real <ul>/<ol> lists, and "&nbsp;" would stop lines from wrapping), and only
 * for the admin's own edits, so loading a post does not count as a change.
 */
const MODULES = {
    toolbar: [
        [{ header: [2, 3, 4, false] }],
        ["bold", "italic", "underline"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["blockquote", "link"],
        ["clean"],
    ],
};
const FORMATS = ["header", "bold", "italic", "underline", "list", "blockquote", "link"];

const BUTTON_LABELS = [
    [".ql-bold", "Qalın"],
    [".ql-italic", "Kursiv"],
    [".ql-underline", "Altdan xətt"],
    ['.ql-list[value="ordered"]', "Nömrəli siyahı"],
    ['.ql-list[value="bullet"]', "Nöqtəli siyahı"],
    [".ql-blockquote", "Sitat"],
    [".ql-link", "Link"],
    [".ql-clean", "Formatı təmizlə"],
];

function BodyEditor({ id, value, onChange, placeholder, dir, labelledBy, describedBy, invalid = false, required = false }) {
    const ref = useRef(null);

    useEffect(() => {
        const editor = ref.current?.getEditor();
        if (!editor) return;
        // Loading the text is not an edit: Ctrl+Z must not empty the editor.
        editor.getModule("history")?.clear();
        const toolbar = editor.getModule("toolbar")?.container;
        if (toolbar) {
            toolbar.setAttribute("role", "toolbar");
            toolbar.setAttribute("aria-label", "Mətnin formatı");
            BUTTON_LABELS.forEach(([selector, label]) => toolbar.querySelector(selector)?.setAttribute("aria-label", label));
            toolbar.querySelector(".ql-header .ql-picker-label")?.setAttribute("aria-label", "Abzas və ya başlıq");
        }
        editor.root.parentNode?.querySelector(".ql-tooltip input[type=text]")?.setAttribute("data-link", "https://…");
    }, []);

    // The editable area takes the field's label, hint, error and required state.
    useEffect(() => {
        const root = ref.current?.getEditor()?.root;
        if (!root) return;
        const attrs = {
            role: "textbox",
            "aria-multiline": "true",
            "aria-labelledby": labelledBy,
            "aria-describedby": describedBy,
            "aria-invalid": invalid ? "true" : null,
            "aria-required": required ? "true" : null,
        };
        Object.entries(attrs).forEach(([name, v]) => (v ? root.setAttribute(name, v) : root.removeAttribute(name)));
    }, [labelledBy, describedBy, invalid, required]);

    return (
        <div className={`cms-quill${invalid ? " is-invalid" : ""}`} dir={dir}>
            <ReactQuill
                ref={ref}
                id={id}
                theme="snow"
                defaultValue={value}
                modules={MODULES}
                formats={FORMATS}
                placeholder={placeholder}
                onChange={(_html, _delta, source, editor) => {
                    if (source === "user") onChange(editor.getSemanticHTML().replaceAll("&nbsp;", " "));
                }}
            />
        </div>
    );
}

export default BodyEditor;
