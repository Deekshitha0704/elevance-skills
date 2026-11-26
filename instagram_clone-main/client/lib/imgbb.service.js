export const uploadImage = async (file) => {
  try {
    if (process.env.IMGBB_API_KEY && process.env.IMGBB_API_KEY !== "undefined") {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(
        `https://api.imgbb.com/1/upload?key=${process.env.IMGBB_API_KEY}`,
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await res.json();

      if (data.success) {
        return {
          url: data.data.url,
          type: "image",
          width: Number(data.data.width),
          height: Number(data.data.height),
        };
      }
    }
  } catch (err) {
    console.warn("External image upload warning, falling back to local media buffer:", err.message);
  }

  // Robust offline/local fallback converting file to Data URL
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        url: reader.result,
        type: file?.type?.startsWith("video") ? "video" : "image",
        width: 1080,
        height: 1080,
      });
    };
    reader.readAsDataURL(file);
  });
};
