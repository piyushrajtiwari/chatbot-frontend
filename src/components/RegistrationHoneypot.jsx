export default function RegistrationHoneypot() {
  // Keep this text field available to form-filling bots, but outside the human UI.
  // Do not disable it: FormData must include its value for the backend check.
  return (
    <div
      aria-hidden="true"
      style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}
    >
      <label htmlFor="registration-website">Website — leave this field empty</label>
      <input
        id="registration-website"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        defaultValue=""
      />
    </div>
  );
}
