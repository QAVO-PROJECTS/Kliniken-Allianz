import { useEffect, useState } from "react";
import { useUpdateCatalogMutation } from "../../../api/userApi.js";
import UnsavedBar from "../../../components/admin/cms/UnsavedBar.jsx";
import { BLOCKED_REASON, CATALOG_API_READY, catalog, useCatalog } from "./catalogModel.js";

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

    const save = async () => {
        setError("");
        try {
            await updateCatalog(draft).unwrap();
            setSaved(change || "Dəyişikliklər yadda saxlanıldı.");
            catalog.commit();
        } catch {
            setError("Yadda saxlamaq alınmadı. Yenidən cəhd edin.");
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
