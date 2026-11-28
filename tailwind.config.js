import animate from "tailwindcss-animate";

const token = (name) => `hsl(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, `${i / 100}`])),
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		colors: {
  			background: token('background'),
  			foreground: token('foreground'),
  			card: {
  				DEFAULT: token('card'),
  				foreground: token('card-foreground')
  			},
  			popover: {
  				DEFAULT: token('popover'),
  				foreground: token('popover-foreground')
  			},
  			primary: {
  				DEFAULT: token('primary'),
  				foreground: token('primary-foreground')
  			},
  			secondary: {
  				DEFAULT: token('secondary'),
  				foreground: token('secondary-foreground')
  			},
  			muted: {
  				DEFAULT: token('muted'),
  				foreground: token('muted-foreground')
  			},
  			accent: {
  				DEFAULT: token('accent'),
  				foreground: token('accent-foreground')
  			},
  			destructive: {
  				DEFAULT: token('destructive'),
  				foreground: token('destructive-foreground')
  			},
  			border: token('border'),
  			input: token('input'),
  			ring: token('ring'),
  			chart: {
  				'1': token('chart-1'),
  				'2': token('chart-2'),
  				'3': token('chart-3'),
  				'4': token('chart-4'),
  				'5': token('chart-5')
  			},
  			sidebar: {
  				DEFAULT: token('sidebar-background'),
  				foreground: token('sidebar-foreground'),
  				primary: token('sidebar-primary'),
  				'primary-foreground': token('sidebar-primary-foreground'),
  				accent: token('sidebar-accent'),
  				'accent-foreground': token('sidebar-accent-foreground'),
  				border: token('sidebar-border'),
  				ring: token('sidebar-ring')
  			}
  		},
  		fontFamily: {
  			heading: ['var(--font-heading)'],
  			body: ['var(--font-body)'],
  			display: ['var(--font-display)'],
  			mono: ['var(--font-mono)']
  		},
  		keyframes: {
  			'accordion-down': {
  				from: { height: '0' },
  				to: { height: 'var(--radix-accordion-content-height)' }
  			},
  			'accordion-up': {
  				from: { height: 'var(--radix-accordion-content-height)' },
  				to: { height: '0' }
  			},
  			'soft-in': {
  				from: { opacity: '0', transform: 'translateY(6px)' },
  				to: { opacity: '1', transform: 'translateY(0)' }
  			},
  			'bar-dance': {
  				'0%, 100%': { transform: 'scaleY(0.3)' },
  				'50%': { transform: 'scaleY(1)' }
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			'soft-in': 'soft-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
  			'bar-dance': 'bar-dance 0.9s ease-in-out infinite'
  		}
  	}
  },
  plugins: [animate],
}
