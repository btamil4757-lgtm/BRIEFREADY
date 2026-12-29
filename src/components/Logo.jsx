import { Link } from 'react-router-dom';
import './Logo.css';

export default function Logo() {
  return (
    <Link to="/" className="br-logo" aria-label="BriefReady Home">
      <svg
        className="br-logo__mark"
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#3A0F34" />
        <path
          d="M9 10.5C9 9.67157 9.67157 9 10.5 9H17.5C20.2614 9 22.5 11.2386 22.5 14C22.5 15.5877 21.7599 17.0026 20.6064 17.9178C22.0548 18.7077 23 20.2442 23 22C23 22.5523 22.5523 23 22 23H10.5C9.67157 23 9 22.3284 9 21.5V10.5Z"
          stroke="#DDE3E8"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="14" r="2.2" fill="#EAAA00" />
        <path
          d="M13 19.5H18.5"
          stroke="#EAAA00"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span className="br-logo__text">
        Brief<span className="br-logo__accent">Ready</span>
      </span>
    </Link>
  );
}
