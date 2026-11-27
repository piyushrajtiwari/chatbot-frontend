export default function LogoLoader({ label = 'MainChatbot is thinking' }) {
  return <div className="logo-loader" role="status"><span className="logo-loader-mark"><img src="/mainchat-logo.svg" alt="" width="32" height="32" /></span><span>{label}<span className="loading-dots" aria-hidden="true">···</span></span></div>;
}
