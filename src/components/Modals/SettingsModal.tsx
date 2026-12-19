import React from "react";
import type { ISettings } from "@/components/Workspace/Playground";
import useLocalStorage from "@/hooks/useLocalStorage";
import Dialog from "./Dialog";

const EDITOR_FONT_SIZES = ["12px", "13px", "14px", "15px", "16px", "17px", "18px"];

interface SettingsModalProps {
  settings: ISettings;
  setSettings: React.Dispatch<React.SetStateAction<ISettings>>;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ settings, setSettings }) => {
  const [, setFontSize] = useLocalStorage("lcc-fontSize", "16px");
  return (
    <Dialog titleId="settings-title" onClose={() => setSettings((prev) => ({ ...prev, settingsModalIsOpen: false }))}>
      <h2 id="settings-title" className="text-xl font-semibold">
        Settings
      </h2>
      <label className="mt-6 flex flex-wrap items-center justify-between gap-4">
        Editor font size
        <select
          value={settings.fontSize}
          onChange={(event) => {
            setFontSize(event.target.value);
            setSettings((prev) => ({ ...prev, fontSize: event.target.value }));
          }}
          className="min-h-[44px] rounded-lg border border-line bg-charcoalBlack px-3"
        >
          {EDITOR_FONT_SIZES.map((size) => (
            <option key={size}>{size}</option>
          ))}
        </select>
      </label>
    </Dialog>
  );
};

export default SettingsModal;
