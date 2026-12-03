import { useState } from 'react';

interface TagFilterProps {
  availableTags: string[];
  selectedTags: string[];
  eventName?: string;
}

const DEFAULT_TAGS = ['ML', 'Systems', 'Tutorial', 'Project', 'Notes'] as const;

export default function TagFilter({ availableTags, selectedTags, eventName = 'tag-filter-change' }: TagFilterProps) {
  const [localSelected, setLocalSelected] = useState<string[]>(selectedTags);
  const tags = availableTags.length > 0 ? availableTags : [...DEFAULT_TAGS];

  const handleTagClick = (tag: string) => {
    const newSelected = localSelected.includes(tag)
      ? localSelected.filter((t) => t !== tag)
      : [...localSelected, tag];

    setLocalSelected(newSelected);
    window.dispatchEvent(new CustomEvent(eventName, { detail: newSelected }));
  };

  return (
    <div className="tag-filter">
      <label className="tag-filter-label">按标签筛选</label>
      <div className="tag-pills">
        {tags.map((tag) => {
          const isSelected = localSelected.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              className={`tag-pill ${isSelected ? 'selected' : ''}`}
              onClick={() => handleTagClick(tag)}
              aria-pressed={isSelected}
            >
              {tag}
            </button>
          );
        })}
      </div>
    </div>
  );
}