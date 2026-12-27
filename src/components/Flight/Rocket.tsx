/** A small rocket for a launch button. Its engine lights up while the button is pointed at or has the focus. The button needs the class "group". */
const Rocket = () => (
  <svg viewBox="0 0 24 24" className="mr-2 h-6 w-6 shrink-0 -rotate-45" aria-hidden="true">
    <path d="M1 12Q5 8 9 9.4V14.6Q5 16 1 12Z" transform="rotate(0 9 12)" className="origin-right scale-x-50 fill-[#c2410c] opacity-0 transition duration-300 [transform-box:fill-box] group-enabled:group-hover:scale-x-100 group-enabled:group-hover:opacity-100 group-enabled:group-focus-visible:scale-x-100 group-enabled:group-focus-visible:opacity-100 motion-reduce:transition-none" />
    <path d="M9 8.6H15Q20 9 23 12Q20 15 15 15.4H9ZM9 8.6L7 5.4H11.5L14 8.6ZM9 15.4L7 18.6H11.5L14 15.4Z" fill="currentColor" />
  </svg>
);
export default Rocket;
