import { useRef } from 'react'
import { Check, X } from 'lucide-react'
import { styles, preview, type StyleId } from './styles'

export function StylePicker({
  value,
  choose,
}: {
  value: StyleId
  choose: (id: StyleId) => void
}) {
  const picker = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        className="terrain"
        aria-label="Earth Styles"
        title="Earth Styles"
        aria-haspopup="dialog"
        onClick={() => {
          const dialog = picker.current!
          dialog.showModal()
          dialog
            .querySelector<HTMLButtonElement>('[aria-pressed=true]')
            ?.focus()
        }}
      >
        <img src="./terrain.svg" alt="" />
      </button>
      <dialog
        className="styles"
        ref={picker}
        aria-labelledby="styles-title"
        onClick={(e) => {
          if (e.target === picker.current) picker.current.close()
        }}
      >
        <section>
          <div className="heading">
            <h2 id="styles-title">Earth Styles</h2>
            <button
              aria-label="Close Earth Styles"
              onClick={() => picker.current?.close()}
            >
              <X size={21} />
            </button>
          </div>
          <div className="choices">
            {styles.map((style) => (
              <button
                key={style.id}
                aria-pressed={style.id === value}
                title={style.description}
                onClick={() => {
                  picker.current?.close()
                  choose(style.id)
                }}
              >
                <img
                  src={import.meta.env.BASE_URL + preview(style.id)}
                  alt=""
                  width="80"
                  height="80"
                />
                <span>{style.name}</span>
                {value === style.id && <Check aria-hidden="true" size={19} />}
              </button>
            ))}
          </div>
        </section>
      </dialog>
    </>
  )
}
