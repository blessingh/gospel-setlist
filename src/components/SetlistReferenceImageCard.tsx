import { forwardRef } from 'react'
import type { SetlistReferenceModel } from '../lib/setlists/setlistReferenceModel'

interface SetlistReferenceImageCardProps {
  model: SetlistReferenceModel
}

export const SetlistReferenceImageCard = forwardRef<
  HTMLDivElement,
  SetlistReferenceImageCardProps
>(function SetlistReferenceImageCard({ model }, ref) {
  return (
    <div ref={ref} className="setlist-ref-image-card" data-export-root>
      <header className="setlist-ref-image-card__hero">
        <h1 className="setlist-ref-image-card__date">
          {model.dateLabel ? `SetList · ${model.dateLabel}` : 'SetList'}
        </h1>
      </header>

      <div className="setlist-ref-image-card__body">
        {model.services.map((service, si) => (
          <section
            key={`${service.serviceTitle}-${si}`}
            className={`setlist-ref-image-card__service setlist-ref-image-card__service--${service.slot}`}
          >
            <h2 className="setlist-ref-image-card__service-title">
              {service.serviceTitle}
            </h2>

            {service.sections.length === 0 ? (
              <p className="setlist-ref-image-card__empty">No songs yet</p>
            ) : (
              service.sections.map((block) => (
                <div key={block.section} className="setlist-ref-image-card__block">
                  <p
                    className={`setlist-ref-image-card__section-label setlist-ref-image-card__section-label--${block.section}`}
                  >
                    {block.label}
                  </p>
                  <ol className="setlist-ref-image-card__songs">
                    {block.songs.map((row) => (
                      <li key={row.index} className="setlist-ref-image-card__song">
                        <span className="setlist-ref-image-card__index" aria-hidden>
                          {row.index}.
                        </span>
                        <span className="setlist-ref-image-card__song-main">
                          <span className="setlist-ref-image-card__title">
                            {row.title}
                          </span>
                          {row.note ? (
                            <span className="setlist-ref-image-card__note">
                              {row.note}
                            </span>
                          ) : null}
                        </span>
                        <span className="setlist-ref-image-card__key">
                          {row.key}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))
            )}
          </section>
        ))}
      </div>
    </div>
  )
})