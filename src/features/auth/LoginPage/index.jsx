import { useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import logo from "../../../assets/Logo.png";
import { usePostAdminLoginMutation } from "../../../api/userApi.js";
import { API_ERROR_KIND, parseApiError } from "../../../api/apiError.js";
import { AlertIcon, EyeClosedIcon, EyeIcon } from "../../../components/admin/CmsIcons.jsx";
import { ADMIN_HOME } from "../../../components/admin/shared/navItems.js";
import { setToken } from "../authStorage.js";
import "./index.scss";

const REJECTED = { title: "Giriş alınmadı", text: "E-poçt və ya şifrə yanlışdır. Yenidən yoxlayın." };
const UNREACHABLE = { title: "Serverlə əlaqə yoxdur", text: "İnternet bağlantısını yoxlayın və bir azdan yenidən cəhd edin." };
const isUnreachable = (err) =>
    ["FETCH_ERROR", "TIMEOUT_ERROR"].includes(err?.status) || [502, 503, 504].includes(err?.originalStatus ?? err?.status);

/**
 * Too many attempts from this IP (429), or the account is locked for 15 minutes after
 * 5 wrong passwords (400 whose text says "bloklanıb"): show the server's own text.
 */
const lockedMessage = (err) => {
    const { kind, status, message, serverMessage } = parseApiError(err);
    const locked = kind === API_ERROR_KIND.RATE_LIMIT || (status === 400 && /bloklan/i.test(serverMessage));
    return locked ? { title: REJECTED.title, text: message } : null;
};

/** Where the guard sent the user from; anything outside the CMS falls back to its home. */
const returnPath = (from) => {
    const path = typeof from === "string" ? from : from ? `${from.pathname}${from.search ?? ""}` : "";
    return path.startsWith("/admin/") && !path.startsWith("/admin/login") ? path : ADMIN_HOME;
};

/** Figma "CMS / Giriş" (205:26566 and its error, loading and mobile frames). */
function AdminLogin() {
    const [values, setValues] = useState({ email: "", password: "" });
    const [errors, setErrors] = useState({});
    const [alert, setAlert] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [postAdminLogin, { isLoading }] = usePostAdminLoginMutation();
    const navigate = useNavigate();
    const { state } = useLocation();
    const id = useId();
    const emailRef = useRef(null);
    const passwordRef = useRef(null);

    const change = (e) => {
        const { name, value } = e.target;
        setValues((v) => ({ ...v, [name]: value }));
        setErrors((v) => ({ ...v, [name]: undefined }));
    };

    const reject = (message) => {
        setAlert(message);
        if (message === REJECTED) setValues((v) => ({ ...v, password: "" }));
        passwordRef.current?.focus();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isLoading) return;
        setAlert(null);

        const email = values.email.trim();
        const next = {};
        if (!email) next.email = "E-poçt ünvanını daxil edin.";
        else if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "E-poçt ünvanını düzgün yazın.";
        if (!values.password) next.password = "Şifrəni daxil edin.";
        setErrors(next);
        if (next.email) { emailRef.current?.focus(); return; }
        if (next.password) { passwordRef.current?.focus(); return; }

        try {
            // Response shape: { statusCode: 200, data: { token, expireDate } }
            const response = await postAdminLogin({ email, password: values.password }).unwrap();
            const token = response?.data?.token;
            if (response?.statusCode !== 200 || !token) { reject(REJECTED); return; }
            setToken(token, response.data.expireDate);
            navigate(returnPath(state?.from), { replace: true });
        } catch (err) {
            reject(isUnreachable(err) ? UNREACHABLE : lockedMessage(err) ?? REJECTED);
        }
    };

    const fieldProps = (name) => ({
        id: `${id}-${name}`,
        name,
        value: values[name],
        onChange: change,
        "aria-required": true,
        "aria-invalid": errors[name] ? true : undefined,
        "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
    });
    const fieldError = (name) => errors[name] && (
        <p className="cms-login__error" id={`${id}-${name}-error`}>
            <AlertIcon size={16} />
            {errors[name]}
        </p>
    );

    return (
        <main className="cms-login">
            <title>Giriş | Kliniken Allianz CMS</title>
            <meta name="robots" content="noindex, nofollow" />

            <div className="cms-login__card">
                <img src={logo} alt="Kliniken Allianz" width="118" height="40" />
                <div className="cms-login__head">
                    <h1>Giriş</h1>
                    <p>Kliniken Allianz idarəetmə paneli. Yalnız səlahiyyətli istifadəçilər üçün.</p>
                </div>

                <div role="alert" className="cms-login__live">
                    {alert && (
                        <div className="cms-login__alert">
                            <AlertIcon size={18} />
                            <div>
                                <strong>{alert.title}</strong>
                                <p>{alert.text}</p>
                            </div>
                        </div>
                    )}
                </div>

                <form className="cms-login__form" onSubmit={handleSubmit} noValidate>
                    <div className="cms-login__field">
                        <label htmlFor={`${id}-email`}>E-poçt <span aria-hidden="true">*</span></label>
                        <input
                            {...fieldProps("email")}
                            ref={emailRef}
                            className="cms-login__input"
                            type="email"
                            inputMode="email"
                            autoComplete="username"
                            autoCapitalize="none"
                            spellCheck={false}
                        />
                        {fieldError("email")}
                    </div>

                    <div className="cms-login__field">
                        <label htmlFor={`${id}-password`}>Şifrə <span aria-hidden="true">*</span></label>
                        <div className="cms-login__password">
                            <input
                                {...fieldProps("password")}
                                ref={passwordRef}
                                className="cms-login__input"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label="Şifrəni göstər"
                                aria-pressed={showPassword}
                            >
                                {showPassword ? <EyeClosedIcon /> : <EyeIcon size={16} />}
                            </button>
                        </div>
                        {fieldError("password")}
                    </div>

                    <button type="submit" className="cms-login__submit" aria-busy={isLoading || undefined} aria-disabled={isLoading || undefined}>
                        {isLoading && <Loader2 size={18} aria-hidden="true" />}
                        {isLoading ? "Yüklənir…" : "Daxil ol"}
                    </button>
                </form>
            </div>
            <p className="cms-login__caption">Kliniken Allianz CMS</p>
        </main>
    );
}

export default AdminLogin;
