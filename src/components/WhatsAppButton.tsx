const WhatsAppButton = () => {
  return (
    <a
      href="https://wa.me/8801752171478"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-4 sm:right-6 z-50 flex items-center justify-center w-14 h-14 rounded-full shadow-lg hover:scale-110 active:scale-95 transition-transform duration-200"
      style={{ backgroundColor: "#25D366", bottom: "max(1rem, env(safe-area-inset-bottom))" }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        fill="white"
        className="w-7 h-7"
      >
        <path d="M16.004 0h-.008C7.174 0 0 7.176 0 16.004c0 3.502 1.14 6.746 3.072 9.382L1.062 31.29l6.166-1.98A15.916 15.916 0 0016.004 32C24.826 32 32 24.826 32 16.004S24.826 0 16.004 0zm9.31 22.612c-.39 1.1-2.272 2.1-3.134 2.178-.862.078-1.656.39-5.578-1.162-4.724-1.87-7.72-6.736-7.954-7.048-.234-.312-1.912-2.544-1.912-4.854s1.21-3.444 1.64-3.914c.43-.468.938-.586 1.25-.586.312 0 .624.002.898.016.288.016.674-.11 1.054.804.39.936 1.328 3.244 1.446 3.478.116.234.194.508.04.82-.156.312-.234.508-.468.78-.234.274-.492.612-.702.82-.234.234-.478.488-.206.938.274.468 1.216 2.006 2.612 3.248 1.794 1.596 3.306 2.09 3.774 2.324.468.234.742.196 1.014-.118.274-.312 1.172-1.366 1.484-1.836.312-.468.624-.39 1.054-.234.43.156 2.734 1.29 3.202 1.524.468.234.78.352.898.546.116.196.116 1.132-.274 2.232z" />
      </svg>
    </a>
  );
};

export default WhatsAppButton;
