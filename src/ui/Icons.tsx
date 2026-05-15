import type { JSX } from "react";

interface IconProps {
  size?: number;
  className?: string;
}

const stroke = "currentColor";
const sw = 1.7;

function svg(children: JSX.Element, size: number, className?: string) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconCursor = ({ size = 16, className }: IconProps) =>
  svg(<path d="M5 3l6 16 2-7 7-2z" />, size, className);

export const IconRuler = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M3 16l13-13 5 5L8 21z" />
      <path d="M7 13l2 2M10 10l2 2M13 7l2 2" />
    </>,
    size,
    className,
  );

export const IconMove = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M12 3v18M3 12h18" />
      <path d="M6 9l-3 3 3 3M18 9l3 3-3 3M9 6l3-3 3 3M9 18l3 3 3-3" />
    </>,
    size,
    className,
  );

export const IconRotate = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M3 12a9 9 0 0 1 15.5-6.3" />
      <path d="M19 3v4h-4" />
      <path d="M21 12a9 9 0 0 1-15.5 6.3" />
      <path d="M5 21v-4h4" />
    </>,
    size,
    className,
  );

export const IconCube = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M12 2L3 7v10l9 5 9-5V7z" />
      <path d="M3 7l9 5 9-5M12 12v10" />
    </>,
    size,
    className,
  );

export const IconSplit = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <rect x="3" y="4" width="18" height="16" rx="1.5" />
      <path d="M12 4v16" />
    </>,
    size,
    className,
  );

export const IconSquare = ({ size = 16, className }: IconProps) =>
  svg(<rect x="3" y="4" width="18" height="16" rx="1.5" />, size, className);

export const IconUndo = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M3 7v6h6" />
      <path d="M3 13a9 9 0 1 0 3-6.7L3 9" />
    </>,
    size,
    className,
  );

export const IconRedo = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M21 7v6h-6" />
      <path d="M21 13a9 9 0 1 1-3-6.7L21 9" />
    </>,
    size,
    className,
  );

export const IconGrid = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <rect x="3" y="3" width="18" height="18" rx="1.5" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </>,
    size,
    className,
  );

export const IconMagnet = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M6 3v8a6 6 0 0 0 12 0V3" />
      <path d="M6 7h4M14 7h4" />
    </>,
    size,
    className,
  );

export const IconHelp = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4" />
      <path d="M12 17.5v.01" />
    </>,
    size,
    className,
  );

export const IconCopy = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <rect x="8" y="8" width="13" height="13" rx="1.5" />
      <path d="M16 8V4.5A1.5 1.5 0 0 0 14.5 3h-10A1.5 1.5 0 0 0 3 4.5v10A1.5 1.5 0 0 0 4.5 16H8" />
    </>,
    size,
    className,
  );

export const IconTrash = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
      <path d="M10 11v6M14 11v6" />
    </>,
    size,
    className,
  );

export const IconHome = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M3 12L12 3l9 9" />
      <path d="M5 10v10h14V10" />
    </>,
    size,
    className,
  );

export const IconRoom = ({ size = 16, className }: IconProps) =>
  svg(
    <>
      <path d="M3 4l8-2 10 4v16L11 20 3 22z" />
      <circle cx="3" cy="4" r="1.2" fill={stroke} />
      <circle cx="11" cy="2" r="1.2" fill={stroke} />
      <circle cx="21" cy="6" r="1.2" fill={stroke} />
      <circle cx="21" cy="22" r="1.2" fill={stroke} />
      <circle cx="11" cy="20" r="1.2" fill={stroke} />
      <circle cx="3" cy="22" r="1.2" fill={stroke} />
    </>,
    size,
    className,
  );

export const IconPlus = ({ size = 16, className }: IconProps) =>
  svg(<path d="M12 5v14M5 12h14" />, size, className);
