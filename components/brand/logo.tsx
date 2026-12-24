// Marca Cliste: um "c" geométrico atravessado por uma lâmina de navalha.
// Cores: creme #F3EAD8 (ou tinta #1A1613 em fundo claro) + cobre #F2762E.

type Props = { size?: number; variant?: "dark" | "light" | "tile"; className?: string; title?: string };

export function LogoMark({ size = 32, variant = "dark", className, title = "Cliste" }: Props) {
  const ink = variant === "light" ? "#1A1613" : "#F3EAD8";
  const mark = (
    <>
      <path d="M186.2 79.15A76 76 0 1 0 186.2 176.85" fill="none" stroke={ink} strokeWidth="40" strokeLinecap="round" />
      <path d="M106 109H236L214 147H106A19 19 0 0 1 106 109Z" fill="#F2762E" />
    </>
  );
  return (
    <svg viewBox="0 0 256 256" width={size} height={size} className={className} role="img" aria-label={title}>
      {variant === "tile" ? (
        <>
          <rect width="256" height="256" rx="56" fill="#17120E" />
          <g transform="translate(128 128) scale(0.8) translate(-132 -128)">{mark}</g>
        </>
      ) : (
        <g transform="translate(-4 0)">{mark}</g>
      )}
    </svg>
  );
}

export function Logo({ size = 30, variant = "dark", className, withTagline = false }: Props & { withTagline?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className || ""}`}>
      <LogoMark size={size} variant={variant} />
      <span className="flex flex-col leading-none">
        <span className="font-[720] tracking-[-0.03em]" style={{ fontSize: size * 0.68, color: variant === "light" ? "#1A1613" : "#F3EAD8" }}>cliste</span>
        {withTagline && <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a39a8b]">barbearia</span>}
      </span>
    </span>
  );
}
