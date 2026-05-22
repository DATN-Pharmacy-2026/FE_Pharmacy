import React from 'react';
import { useBranchContext } from '@hooks/useBranchContext';
import { getBranchDisplayName } from '@utils/branch-context';
import { Building2 } from 'lucide-react';
import { AppSelect } from '@components/common';

const BranchSwitcher: React.FC = () => {
  const { branches, selectedBranchId, setSelectedBranch } = useBranchContext();

  if (branches.length === 0) {
    return (
      <div className="flex items-center text-muted-foreground px-3 py-1.5 border rounded-lg bg-muted/50 cursor-not-allowed text-sm h-9">
        <Building2 size={16} className="mr-2" />
        <span>No Branch Access</span>
      </div>
    );
  }

  const options = branches.map(branch => ({
    label: getBranchDisplayName(branch),
    value: branch.id
  }));

  return (
    <div data-testid="branch-switcher" className="flex items-center gap-2">
      <div className="text-muted-foreground">
        <Building2 size={18} />
      </div>
      <AppSelect
        options={options}
        value={selectedBranchId || undefined}
        onValueChange={setSelectedBranch}
        placeholder="Select Branch"
        className="w-full min-w-[160px] max-w-[240px]"
      />
    </div>
  );
};

export default BranchSwitcher;
