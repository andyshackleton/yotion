(() => {
  const select = document.getElementById("demo-brand-colour");
  if (!select) return;
  const field = select.closest("fieldset");
  const custom = field.querySelector(".brand-colour-custom");
  const input = custom.querySelector("input");
  const output = custom.querySelector("output");
  const swatch = field.querySelector(".brand-colour-swatch");

  const preview = document.createElement("div");
  preview.className = "brand-colour-preview";
  preview.innerHTML = "<small>Example of your selected colour</small><strong>Your journey starts here.</strong><span>Enquire about lessons</span>";
  const example = preview.querySelector("span");
  const help = document.createElement("p");
  help.textContent = "We’ll help you choose a colour that suits your school.";
  custom.after(preview, help);

  function sync() {
    const isCustom = select.value === "custom";
    custom.hidden = !isCustom;
    input.disabled = !isCustom;
    const hex = isCustom ? input.value : select.value;
    swatch.style.backgroundColor = hex.startsWith("#") ? hex : "";
    const selected = /^#[0-9a-f]{6}$/i.test(hex);
    preview.style.display = selected ? "" : "none";
    help.hidden = select.value !== "help";
    if (selected) {
      const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
      const luminance = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
      example.style.backgroundColor = hex;
      example.style.color = (luminance + .05) ** 2 >= .0525 ? "#000" : "#fff";
    }
    output.value = input.value.toUpperCase();
  }

  select.addEventListener("change", sync);
  input.addEventListener("input", sync);
  select.form.addEventListener("reset", () => queueMicrotask(sync));
  sync();
})();
