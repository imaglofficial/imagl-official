const $=s=>document.querySelector(s); const say=(el,msg,bad=false)=>{if(el){el.textContent=msg;el.classList.toggle('danger',bad)}}; const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); const requireLogin=()=>{if(!window.imaglUser){location.href='login.html';return false}return true};
const mediaInput = document.getElementById("postMedia");
const mediaPreview = document.getElementById("mediaPreview");

if (mediaInput && mediaPreview) {
  mediaInput.addEventListener("change", function () {
    mediaPreview.innerHTML = "";

    const file = this.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/") &&
        !file.type.startsWith("video/")) {
      alert("Please select an image or video.");
      this.value = "";
      return;
    }

    const url = URL.createObjectURL(file);
    const preview = document.createElement(
      file.type.startsWith("image/") ? "img" : "video"
    );

    preview.src = url;

    if (preview.tagName === "VIDEO") {
      preview.controls = true;
    }

    mediaPreview.appendChild(preview);
  });
}
