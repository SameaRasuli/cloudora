import './Logo.css';

function Logo() {
  return (
    <div className="logo">
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M7 18H17C19.2 18 21 16.2 21 14C21 11.9 19.4 10.2 17.3 10C16.6 7.7 14.5 6 12 6C8.9 6 6.4 8.4 6.1 11.5C4.3 11.9 3 13.4 3 15.2C3 16.8 4.8 18 7 18Z"
          stroke="#5685FF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span>Cloudora</span>
    </div>
  );
}

export default Logo;