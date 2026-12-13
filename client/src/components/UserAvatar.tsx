import { memo, useState, type ReactNode } from 'react';
import { CircleUser } from 'lucide-react';

// Key by src at the call site so a changed Telegram photo starts with its own fallback.
export function AvatarContent({ src, alt = '', children }: { src?: string; alt?: string; children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && children}
      {src && (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ visibility: loaded ? 'visible' : 'hidden' }}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(false)}
        />
      )}
    </>
  );
}

interface UserAvatarProps {
  photoUrl?: string;
  firstName?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  variant?: 'default' | 'navigation';
}

const UserAvatar = memo<UserAvatarProps>(({ photoUrl, firstName, size = 'md', className = '', variant = 'default' }) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  const navigation = variant === 'navigation';
  const initial = firstName?.trim().charAt(0).toUpperCase();
  return (
    <div
      className={`${sizeClasses[size]} relative rounded-full overflow-hidden flex items-center justify-center font-bold text-white ${className}`}
      style={!navigation && (initial || photoUrl) ? {
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        border: '2px solid rgba(255, 255, 255, 0.3)',
      } : undefined}
    >
      <AvatarContent key={photoUrl} src={photoUrl} alt={firstName || 'User'}>
        {navigation && initial ? (
          <span className="flex h-full w-full items-center justify-center bg-[#e5e5ea] text-[#3a3a3c]">{initial}</span>
        ) : initial || <CircleUser className={`${iconSizes[size]} text-white/70`} strokeWidth={2} />}
      </AvatarContent>
    </div>
  );
});

UserAvatar.displayName = 'UserAvatar';

export default UserAvatar;
