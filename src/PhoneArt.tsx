// The logo at poster size, with the phone showing what Remote Code is for.
export const PhoneArt = () => <svg className="phone-art" aria-hidden="true" viewBox="-10 -10 660 560" preserveAspectRatio="xMinYMin meet">
  <path className="art-prompt" d="M40 50 L250 260 L40 470" fill="none" stroke="#FFFFFF" strokeWidth="84" strokeLinecap="round" strokeLinejoin="round" />
  <g className="art-phone"><rect x="350" width="276" height="524" rx="48" fill="#FF7352" /><rect x="368" y="18" width="240" height="488" rx="32" fill="#FFFFFF" />
    <g fill="#14162B"><text x="388" y="66" fontSize="15" fill="#585B73">storefront</text>
      <rect x="388" y="90" width="200" height="52" rx="12" fill="#E7EAFF" /><text x="402" y="121" fontSize="14">Fix the gift card bug</text>
      <text x="388" y="178" fontSize="14">The fix works. Staging</text><text x="388" y="199" fontSize="14">needs a migration.</text>
      <rect x="380" y="286" width="216" height="206" rx="20" fill="#FFE8E0" /><text x="398" y="322" fontSize="17" fontWeight="600">Run it on staging?</text>
      <rect x="398" y="338" width="180" height="32" rx="7" fill="#FFFFFF" /><text x="408" y="359" fontSize="13" className="mono">npm run db:migrate</text>
      <rect x="398" y="386" width="180" height="42" rx="10" fill="#2B3FE0" /><text x="488" y="412" fontSize="15" fontWeight="500" textAnchor="middle" fill="#FFFFFF">Approve</text>
      <text x="488" y="462" fontSize="15" fontWeight="500" textAnchor="middle">Decline</text></g></g></svg>;
