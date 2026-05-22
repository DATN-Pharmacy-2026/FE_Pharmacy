import React from 'react';
import { useBranchContext } from '@hooks/useBranchContext';
import { getBranchDisplayName } from '@utils/branch-context';
import { Building2 } from 'lucide-react';
import { AppSelect } from '@components/common';

const BranchSwitcher: React.FC = () => {
  const { branches, selectedBranchId, setSelectedBranch, isLoadingBranches, branchError } = useBranchContext();

  if (isLoadingBranches) {
    return (
      <div className="flex items-center text-muted-foreground px-3 py-1.5 border rounded-lg bg-muted/50 text-sm h-9">
        <Building2 size={16} className="mr-2" />
        <span>Đang tải danh sách chi nhánh...</span>
      </div>
    );
  }

  if (branches.length === 0) {
    return (
      <div className="flex items-center text-muted-foreground px-3 py-1.5 border rounded-lg bg-muted/50 cursor-not-allowed text-sm h-9">
        <Building2 size={16} className="mr-2" />
        <span>{branchError || 'Không có chi nhánh được phân quyền.'}</span>
      </div>
    );
  }

  const options = branches.map((branch) => ({
    label: getBranchDisplayName(branch),
    value: branch.id,
  }));

  return (
    <div data-testid="admin-branch-selector" className="flex items-center gap-2">
      <div className="text-muted-foreground">
        <Building2 size={18} />
      </div>
      <AppSelect
        options={options}
        value={selectedBranchId || undefined}
        onValueChange={(value) => {
          void setSelectedBranch(value);
        }}
        placeholder="Chọn chi nhánh"
        className="w-full min-w-[160px] max-w-[240px]"
      />
    </div>
  );
};

export default BranchSwitcher;
