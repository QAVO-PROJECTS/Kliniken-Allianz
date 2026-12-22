import { toColumns, useColumnCount } from '../../../components/patterns/useColumnCount.js';

// Column layouts of "Rayonlara turlar" (desktop 3 columns, tablet 2, mobile a
// list). Each column repeats its own shape sequence, as drawn in Figma, and
// the second column is pushed down (96 desktop, 64 tablet) for the rhythm.
const LAYOUTS = {
    3: [['tall', 'square'], ['square', 'tall'], ['wide', 'tall']],
    2: [['tall', 'square', 'wide'], ['square', 'tall', 'wide']],
    1: [['square', 'wide', 'wide']],
};

/**
 * Masonry of tour cards: item i goes to column i % n (Figma's placement for
 * the API order). `renderItem(item, shape)` returns the card.
 * Focus and reading order follow the columns (as in Figma's frames).
 */
function TourMasonry({ items, renderItem, getKey }) {
    const columns = useColumnCount();
    const layout = LAYOUTS[columns];

    return (
        <div className={`wl-v2__masonry wl-v2__masonry--${columns}`}>
            {toColumns(items, columns).map((col, c) => (
                <ul key={c} className="wl-v2__col">
                    {col.map((item, r) => (
                        <li key={getKey(item)}>{renderItem(item, layout[c][r % layout[c].length])}</li>
                    ))}
                </ul>
            ))}
        </div>
    );
}

export default TourMasonry;
