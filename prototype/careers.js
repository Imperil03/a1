(() => {
  "use strict";
  const careerRoleInput = document.querySelector("#career-role");
  const careerDialog = document.querySelector("[data-career-dialog]");
  const careerDialogClose = careerDialog?.querySelector(
    "[data-career-dialog-close]",
  );
  const careerDialogOpeners = Array.from(
    document.querySelectorAll(
      "[data-career-dialog-open], [data-application-role]",
    ),
  );
  let careerDialogReturnFocus = null;

  careerDialogOpeners.forEach((opener) => {
    opener.addEventListener("click", (event) => {
      if (careerRoleInput instanceof HTMLInputElement) {
        careerRoleInput.value = opener.dataset.applicationRole ?? "";
      }

      if (
        !(careerDialog instanceof HTMLDialogElement) ||
        typeof careerDialog.showModal !== "function"
      ) {
        return;
      }

      event.preventDefault();
      careerDialogReturnFocus = opener;
      careerDialog.showModal();
      careerDialog
        .querySelector('input[name="name"]')
        ?.focus({ preventScroll: true });
    });
  });

  careerDialogClose?.addEventListener("click", () => {
    careerDialog?.close();
  });

  careerDialog?.addEventListener("click", (event) => {
    if (event.target === careerDialog) {
      careerDialog.close();
    }
  });

  careerDialog?.addEventListener("close", () => {
    careerDialogReturnFocus?.focus();
    careerDialogReturnFocus = null;
  });

  const careerFileInput = document.querySelector("[data-career-file]");
  const careerFileName = document.querySelector("[data-career-file-name]");

  careerFileInput?.addEventListener("change", () => {
    if (!(careerFileInput instanceof HTMLInputElement) || !careerFileName) {
      return;
    }

    careerFileName.textContent = careerFileInput.files?.[0]?.name ?? "";
  });
})();
