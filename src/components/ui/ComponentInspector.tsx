import { X } from 'lucide-react';
import { HARDWARE_COMPONENT_MAP, HARDWARE_COMPONENTS } from '../../three/hardwareSpecs';
import type { HardwareComponentId } from '../../types/glove';

interface ComponentInspectorProps {
  selectedComponent: HardwareComponentId | null;
  onSelectComponent: (id: HardwareComponentId) => void;
  onClose?: () => void;
}

export function ComponentInspector({
  selectedComponent,
  onSelectComponent,
  onClose,
}: ComponentInspectorProps) {
  if (!selectedComponent) return null;

  const info = HARDWARE_COMPONENT_MAP[selectedComponent];
  const isEsp32 = selectedComponent === 'esp32';

  return (
    <aside
      className="w-full rounded-xl border border-sky-400/25 bg-[#0d121a]/95 p-4 shadow-2xl"
      aria-label={`${info.name} hardware inspection`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-2.5">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-sky-400">
            {isEsp32 ? 'Microcontroller Inspection (Simulated)' : 'Hardware Component'}
          </p>
          <h2 className="font-display mt-0.5 text-sm font-semibold text-slate-100">
            {info.name}
          </h2>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Clear selected hardware highlight"
            title="Clear 3D selection"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Component Details */}
      {isEsp32 ? (
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs leading-relaxed md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-white/8 bg-[#080b10] p-3">
            <h3 className="font-medium text-slate-200">What ESP32 Is</h3>
            <p className="mt-1 text-slate-400">
              A compact dual-core microcontroller development board (ESP32-WROOM-32) featuring multi-channel 12-bit analog-to-digital converters (ADCs), GPIO pins, and wireless interfaces.
            </p>
          </div>
          <div className="rounded-lg border border-white/8 bg-[#080b10] p-3">
            <h3 className="font-medium text-slate-200">Why It Is Used Here</h3>
            <p className="mt-1 text-slate-400">
              Its small wrist-friendly footprint, low power draw from a 3.7V Li-Po cell, and 5+ simultaneous ADC channels make it ideal for a wearable smart glove.
            </p>
          </div>
          <div className="rounded-lg border border-white/8 bg-[#080b10] p-3">
            <h3 className="font-medium text-slate-200">How It Receives Sensor Readings</h3>
            <p className="mt-1 text-slate-400">
              Analog voltages from the five dorsal flex-sensor dividers arrive via the connecting wires at ADC pins GPIO34, GPIO35, GPIO32, GPIO33, and GPIO25.
            </p>
          </div>
          <div className="rounded-lg border border-white/8 bg-[#080b10] p-3">
            <h3 className="font-medium text-slate-200">How It Processes Readings for Gestures</h3>
            <p className="mt-1 text-slate-400">
              Firmware samples the five channels, applies noise smoothing and min-max calibration, and builds a normalized 5-value vector ready for gesture classification.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs leading-relaxed md:grid-cols-3">
          <div className="rounded-lg border border-white/8 bg-[#080b10] p-3">
            <h3 className="font-medium text-slate-200">Purpose</h3>
            <p className="mt-1 text-slate-400">{info.purpose}</p>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#080b10] p-3">
            <h3 className="font-medium text-slate-200">How It Works</h3>
            <p className="mt-1 text-slate-400">{info.howItWorks}</p>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#080b10] p-3">
            <h3 className="font-medium text-slate-200">Role in Smart Glove</h3>
            <p className="mt-1 text-slate-400">{info.roleInGlove}</p>
          </div>
        </div>
      )}

      {/* Quick Component Switcher */}
      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
        {HARDWARE_COMPONENTS.map((comp) => {
          const active = comp.id === selectedComponent;
          return (
            <button
              key={comp.id}
              type="button"
              onClick={() => onSelectComponent(comp.id)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                active
                  ? 'border border-sky-400/35 bg-sky-500/20 text-sky-300'
                  : 'border border-white/8 bg-[#080b10] text-slate-400 hover:text-slate-200'
              }`}
            >
              {comp.label}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
