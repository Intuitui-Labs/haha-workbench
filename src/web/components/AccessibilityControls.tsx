import { DEFAULT_A11Y_PREFS, type AccessibilityPrefs, type DesignConfig } from '../designTokens.js';
import { Button, Card, Pill, SectionHeading, ToggleRow } from './ui.js';
import { ResetIcon, SlidersIcon } from './Icons.js';

/**
 * Reusable Accessibility Controls inspired by Citra Lab's toolbar (citralab.lk),
 * rendered with a neutral universal sliders icon (no disabled-person/wheelchair glyph).
 * Works standalone inside Global Settings or embedded in any workbench/drawer.
 */
export function AccessibilityControls({
  design,
  onUpdateDesign,
}: {
  design: DesignConfig;
  onUpdateDesign: (patch: Partial<DesignConfig>) => void;
}) {
  const a11y = design.a11y ?? DEFAULT_A11Y_PREFS;
  const setA11y = (patch: Partial<AccessibilityPrefs>) =>
    onUpdateDesign({ a11y: { ...a11y, ...patch } });

  const activeCount = Object.values(a11y).filter(Boolean).length + (design.scalePct !== 100 ? 1 : 0);

  return (
    <Card style={{ display: 'grid', gap: '0.65rem' }}>
      <SectionHeading
        aside={
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <Pill tone={activeCount > 0 ? 'accent' : 'neutral'}>{activeCount} active</Pill>
            <Button
              onClick={() => onUpdateDesign({ scalePct: 100, a11y: { ...DEFAULT_A11Y_PREFS } })}
              title="Reset accessibility settings"
            >
              <ResetIcon size={14} /> Reset
            </Button>
          </div>
        }
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <SlidersIcon size={16} /> Accessibility &amp; Reading Aids
        </span>
      </SectionHeading>

      <div className="a11y-scale-row">
        <span className="ui-muted">Text Size ({design.scalePct}%)</span>
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          <Button
            onClick={() => onUpdateDesign({ scalePct: Math.max(80, design.scalePct - 10) })}
            aria-label="Decrease text size"
          >
            − Decrease
          </Button>
          <Button
            onClick={() => onUpdateDesign({ scalePct: Math.min(140, design.scalePct + 10) })}
            aria-label="Increase text size"
          >
            + Increase
          </Button>
        </div>
      </div>

      <div className="settings-grid">
        <ToggleRow
          label="Grayscale"
          description="Monochrome filter to reduce color glare."
          checked={a11y.grayscale}
          onChange={() => setA11y({ grayscale: !a11y.grayscale })}
        />
        <ToggleRow
          label="High Contrast"
          description="Boost foreground/background contrast."
          checked={a11y.highContrast}
          onChange={() => setA11y({ highContrast: !a11y.highContrast, negativeContrast: false })}
        />
        <ToggleRow
          label="Negative Contrast"
          description="Invert colors for dark-on-light sensitivity."
          checked={a11y.negativeContrast}
          onChange={() => setA11y({ negativeContrast: !a11y.negativeContrast, highContrast: false })}
        />
        <ToggleRow
          label="Light Background"
          description="Force clean warm-paper light background."
          checked={a11y.lightBackground}
          onChange={() => setA11y({ lightBackground: !a11y.lightBackground })}
        />
        <ToggleRow
          label="Underline Links"
          description="Underline all links and interactive references."
          checked={a11y.underlineLinks}
          onChange={() => setA11y({ underlineLinks: !a11y.underlineLinks })}
        />
        <ToggleRow
          label="Readable Font"
          description="Switch all text to clean high-legibility sans."
          checked={a11y.readableFont}
          onChange={() => setA11y({ readableFont: !a11y.readableFont })}
        />
        <ToggleRow
          label="Reduce Motion"
          description="Minimize transitions and UI animations."
          checked={a11y.reduceMotion}
          onChange={() => setA11y({ reduceMotion: !a11y.reduceMotion })}
        />
      </div>
    </Card>
  );
}
