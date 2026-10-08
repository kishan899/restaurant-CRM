/**
 * Builds a nested category tree from a flat array of categories.
 * Each node has a `children` array containing its sub-categories.
 *
 * @param {Array} categories - Flat array of category documents
 * @param {string|null} parentId - Parent ID to start from (null = top level)
 * @returns {Array} Nested tree structure
 */
export const buildCategoryTree = (categories, parentId = null) => {
  return categories
    .filter((cat) => {
      const catParent = cat.parent ? cat.parent.toString() : null;
      const target = parentId ? parentId.toString() : null;
      return catParent === target;
    })
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      || new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      || a._id.toString().localeCompare(b._id.toString()))
    .map((cat) => ({
      ...cat.toObject(),
      children: buildCategoryTree(categories, cat._id),
    }));
};
