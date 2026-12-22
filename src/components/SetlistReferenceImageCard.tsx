import { forwardRef } from 'react'
import type { SetlistReferenceModel } from '../lib/setlists/setlistReferenceModel'

interface SetlistReferenceImageCardProps {
  model: SetlistReferenceModel
  variant?: 'default' | 'christmas'
}

export const SetlistReferenceImageCard = forwardRef<
  HTMLDivElement,
  SetlistReferenceImageCardProps
>(function SetlistReferenceImageCard({ model, variant = 'default' }, ref) {
  const christmas = variant === 'christmas'
  const exportBackground = christmas ? '#5c1212' : '#f1f5f9'

  return (
    <div
      ref={ref}
      className={`setlist-ref-image-card${christmas ? ' setlist-ref-image-card--christmas' : ''}`}
      data-export-root
      data-export-background={exportBackground}
    >
      {christmas ? (
        <div className="setlist-ref-image-card__festive-art" aria-hidden>
          <span className="setlist-ref-image-card__flake setlist-ref-image-card__flake--1">
            ❄
          </span>
          <span className="setlist-ref-image-card__flake setlist-ref-image-card__flake--2">
            ❄
          </span>
          <span className="setlist-ref-image-card__flake setlist-ref-image-card__flake--3">
            ✦
          </span>
          <span className="setlist-ref-image-card__flake setlist-ref-image-card__flake--4">
            ✦
          </span>
          <span className="setlist-ref-image-card__ornament setlist-ref-image-card__ornament--1" />
          <span className="setlist-ref-image-card__ornament setlist-ref-image-card__ornament--2" />
        </div>
      ) : null}
      <header className="setlist-ref-image-card__hero">
        {christmas ? (
          <p className="setlist-ref-image-card__christmas-eyebrow">
            <span aria-hidden>✦</span> Christmas worship <span aria-hidden>✦</span>
          </p>
        ) : null}
        <h1 className="setlist-ref-image-card__date">
          {christmas
            ? model.dateLabel
              ? model.dateLabel
              : 'Christmas setlist'
            : model.dateLabel
              ? `SetList · ${model.dateLabel}`
              : 'SetList'}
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