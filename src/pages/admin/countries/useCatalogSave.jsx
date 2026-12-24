import { useEffect, useState } from "react";
import { useUpdateCatalogMutation } from "../../../api/userApi.js";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { BLOCKED_REASON, CATALOG_API_READY, catalog, catalogErrorText, catalogProblem, useCatalog } from "./catalogModel.js";

/** Unsaved bar + "saved" alert shared by the list and the editor. */
export function useCatalogSave() {
    const { draft, dirty, change } = useCatalog();
    const [saved, setSaved] = useState("");
    const [error, setError] = useState("");
    const [updateCatalog, { isLoading }] = useUpdateCatalogMutation();

    // Warn before a reload or tab close throws the draft away.
    useEffect(() => {
        if (!dirty) return undefined;
        const onUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, [dirty]);

    // One request for every change (PUT /Catalog/update-countries). The answer is the whole
    // catalog again, new specialties with their real ids: it becomes the saved version and the draft.
    const save = async () => {
        setError("");
        const problem = catalogProblem(draft);
        if (problem) { setError(problem); return; }
        try {
            const result = await updateCatalog(draft).unwrap();
            const text = change || "Dəyişikliklər yadda saxlanıldı.";
            if (Array.isArray(result?.data)) catalog.replace(result.data);
            else catalog.commit();
            setSaved(text);
        } catch (e) {
            setError(catalogErrorText(e, draft));
        }
    };

    const bar = dirty ? (
        <UnsavedBar
            message={error || change || "Yadda saxlanmamış dəyişikliklər var."}
            onCancel={() => { setError(""); catalog.reset(); }}
            onSave={save}
            canSave={CATALOG_API_READY}
            saving={isLoading}
            blockedReason={BLOCKED_REASON}
        />
    ) : null;

    return { bar, saved, clearSaved: () => setSaved("") };
}
