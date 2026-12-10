(() => {
  const select = document.getElementById("demo-brand-colour");
  if (!select) return;
  const field = select.closest("fieldset");
  const custom = field.querySelector(".brand-colour-custom");
  const input = custom.querySelector("input");
  const output = custom.querySelector("output");
  const swatch = field.querySelector(".brand-colour-swatch");

  function sync() {
    const isCustom = select.value === "custom";
    custom.hidden = !isCustom;
    input.disabled = !isCustom;
    const hex = isCustom ? input.value : select.value;
    swatch.style.backgroundColor = hex.startsWith("#") ? hex : "";
    output.value = input.value.toUpperCase();
  }

  select.addEventListener("change", sync);
  input.addEventListener("input", sync);
  select.form.addEventListener("reset", () => queueMicrotask(sync));
  sync();
})();
