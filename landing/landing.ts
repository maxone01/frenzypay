import "./landing.css";

// Payment links used to live at the site root (/#/pay/<id>). Keep them working now that the app is at /app/.
if (location.hash.startsWith("#/")) location.replace("/app/" + location.hash);
