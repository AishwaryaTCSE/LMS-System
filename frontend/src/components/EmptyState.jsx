import React from 'react';
import PropTypes from 'prop-types';
import { FiInbox } from 'react-icons/fi';

const EmptyState = ({ 
  title = 'No items found', 
  description = 'There are no items to display at this time.',
  icon: Icon = FiInbox,
  action = null 
}) => {
  return (
    <div className="text-center py-12 px-4">
      <div className="mx-auto flex items-center justify-center h-24 w-24 rounded-full bg-gray-100">
        <Icon className="h-12 w-12 text-gray-400" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-medium text-gray-900">{title}</h3>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
      {action && (
        <div className="mt-6">
          {action}
        </div>
      )}
    </div>
  );
};

EmptyState.propTypes = {
  title: PropTypes.string,
  description: PropTypes.string,
  icon: PropTypes.elementType,
  action: PropTypes.node
};

export default EmptyState;
