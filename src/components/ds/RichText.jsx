import { Trans } from 'react-i18next';

/** Renders a translation that may contain <b>…</b> (accent) and <br/>. */
function RichText({ i18nKey, values }) {
    return <Trans i18nKey={i18nKey} values={values} components={{ b: <strong />, br: <br /> }} />;
}

export default RichText;
