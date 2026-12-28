import {useSettings} from '../context/SettingsContext.jsx';
import { Link } from 'react-router-dom';

export function LogoMark({ className = 'logo-mark' }) {
  return (
    <svg className={className} viewBox="0 0 80 80" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="square">
        <polygon points="40,1 79,40 40,79 1,40" strokeWidth="1.8" />
        <polygon points="40,7 73,40 40,73 7,40" strokeWidth="0.9" opacity="0.55" />
        <path d="M23 28 H41 L23 52 H41" strokeWidth="3.4" />
        <path d="M47 28 V52 H58" strokeWidth="3.4" />
      </g>
    </svg>
  );
}

export default function Logo({ onClick }) {
  const {profile}=useSettings();
  return (
    <Link to="/" className="logo" aria-label="Zayr Laurent Fashion Jewellery home" onClick={onClick}>
      {profile?.logoUrl?<img alt="" width="42" height="42" src={profile.logoUrl}/>:<LogoMark />}
      <span className="logo-text">
        <b>Zayr Laurent</b>
        <small>Fashion Jewellery</small>
      </span>
    </Link>
  );
}
