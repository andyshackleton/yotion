import { brandPalette } from "./yotion-brand-palette";

export function demoBrandColourField() {
  const options = brandPalette.map(({ hex, name }) => `<option value="${hex}">${name}</option>`).join("");
  return `<fieldset class="brand-colour-field">
    <label for="demo-brand-colour">Preferred brand colour</label>
    <div class="brand-colour-control">
      <select id="demo-brand-colour" name="brandColour">
        <option value="">Choose a colour</option>${options}
        <option value="custom">Custom colour</option>
        <option value="help">Help me choose</option>
      </select>
      <span class="brand-colour-swatch" aria-hidden="true"></span>
    </div>
    <div class="brand-colour-custom" hidden>
      <label for="demo-custom-colour">Custom colour</label>
      <input id="demo-custom-colour" name="customColourHex" type="color" value="#175e4c" disabled>
      <output for="demo-custom-colour"></output>
    </div>
    <p class="demo-small">We’ll use your choice in your personalised demo.</p>
  </fieldset>`;
}
