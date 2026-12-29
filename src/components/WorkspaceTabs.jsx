import { WORKSPACE_TABS } from '../constants/workspaceTabs';
import './WorkspaceTabs.css';

export default function WorkspaceTabs({ activeTab, onSelectTab }) {
  return (
    <div className="br-tabs" role="tablist" aria-label="Analysis Sections">
      {WORKSPACE_TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            className={`br-tabs__item ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelectTab(tab.id)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
