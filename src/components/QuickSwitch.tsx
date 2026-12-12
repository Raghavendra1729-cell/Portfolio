type QuickSwitchProps = {
  // `from` is the button, so the new look can grow in from it
  changeTheme: (from: HTMLElement) => void
  changeMusic: () => void
}

/* Two small buttons on the page itself: the next look, and the next song. The full choice is in
   "Look and sound". */
export function QuickSwitch({ changeTheme, changeMusic }: QuickSwitchProps) {
  return (
    <div className="quick">
      <button onClick={(e) => changeTheme(e.currentTarget)}>Change theme</button>
      <button onClick={changeMusic}>Change music</button>
    </div>
  )
}
