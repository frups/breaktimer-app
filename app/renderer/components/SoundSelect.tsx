import { Button, HTMLSelect } from "@blueprintjs/core";
import * as React from "react";
import { SoundType } from "../../types/settings";
import styles from "./SoundSelect.scss";

interface SoundSelectProps {
  value: SoundType;
  onChange: (value: SoundType) => void;
  disabled?: boolean;
  customSoundPath?: string;
  onCustomSoundChange?: (path: string | null) => void;
}

export function SoundSelect({ 
  value, 
  onChange, 
  disabled, 
  customSoundPath,
  onCustomSoundChange 
}: SoundSelectProps) {
  const playSound = (soundType: SoundType) => {
    if (soundType === SoundType.None) return;
    ipcRenderer.invokeStartSound(soundType);
  };

  const playCustomSound = async () => {
    if (customSoundPath) {
      await ipcRenderer.invokeCustomSoundPlay(customSoundPath);
    }
  };

    const handlePlaySound = () => {
    if (value === SoundType.Custom) {
      playCustomSound();
    } else {
      playSound(value);
    }
  };
  
  const openAddSoundWindow = async () => {
    try {
      const filePath = await ipcRenderer.invokeFileUploadOpen();
      if (filePath) {
        const copiedPath = await ipcRenderer.invokeCustomSoundAdd(filePath);
        if (copiedPath && onCustomSoundChange) {
          onCustomSoundChange(copiedPath);
          onChange(SoundType.Custom);
        }
      }
    } catch (error) {
      console.error("Error selecting custom sound:", error);
    }
  };

  return (
    <div className={styles.soundSelect}>
      <HTMLSelect
        value={value}
        onChange={(e) => onChange(e.target.value as SoundType)}
        disabled={disabled}
        style={{ flex: 1 }}
      >
        <option value={SoundType.None}>None</option>
        <option value={SoundType.Gong}>Gong</option>
        <option value={SoundType.Blip}>Blip</option>
        <option value={SoundType.Bloop}>Bloop</option>
        <option value={SoundType.Ping}>Ping</option>
        <option value={SoundType.Scifi}>Sci-fi</option>
        <option value={SoundType.Custom}>
          Custom{customSoundPath ? ` (${customSoundPath.split('/').pop()})` : ''}
        </option>
      </HTMLSelect>
      {value !== SoundType.None && (
        <Button
          icon="play"
          minimal
          disabled={disabled}
          onClick={() => handlePlaySound()}
          title="Play sound"
        />
      )}
      <Button
        icon="upload"
        minimal
        disabled={disabled}
        onClick={() => openAddSoundWindow()}
        title="Add custom sound"
      />
    </div>
  );
}
