import './detailHero.scss';

/** Loading state of a V2 detail page: crumbs, head, gallery and panel blocks. */
function DetailSkeleton() {
    return (
        <div className="p-detail p-detail--page wrap" aria-busy="true">
            <div className="p-detail__skel p-detail__skel--crumbs" />
            <div className="p-detail__head">
                <div className="p-detail__skel p-detail__skel--tag" />
                <div className="p-detail__skel p-detail__skel--title" />
            </div>
            <div className="p-detail__hero">
                <div className="p-detail__gallery"><div className="p-detail__skel p-detail__skel--main" /></div>
                <div className="p-detail__skel p-detail__skel--about" />
            </div>
        </div>
    );
}

export default DetailSkeleton;
