import './ChoiceButtons.css'

interface Choice {
  label: string
  command: string
}

interface ChoiceButtonsProps {
  choices: Choice[]
  onSelect: (command: string) => void
  disabled?: boolean
}

export function ChoiceButtons({ choices, onSelect, disabled = false }: ChoiceButtonsProps) {
  if (choices.length === 0) return null

  return (
    <div className="choice-buttons">
      {choices.map((choice, index) => (
        <button
          key={`${choice.command}-${index}`}
          className="choice-button"
          onClick={() => onSelect(choice.command)}
          disabled={disabled}
          type="button"
        >
          {choice.label}
        </button>
      ))}
    </div>
  )
}
