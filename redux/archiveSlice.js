import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [],
};

const archiveSlice = createSlice({
  name: 'archive',
  initialState,
  reducers: {

    /* ================= ADD OR UPDATE ================= */
    addToArchive: (state, action) => {
      const { ItemCode, Qty } = action.payload;

      const existingItem = state.items.find(
        item => item.ItemCode === ItemCode
      );

      if (existingItem) {
        // ✅ UPDATE IF ALREADY EXISTS
        existingItem.Qty = Number(Qty) || 0;
      } else {
        // ✅ ADD NEW
        state.items.push({
          ...action.payload,
          Qty: Number(Qty) || 0,
        });
      }
    },

    /* ================= UPDATE QTY ================= */
    updateArchiveQty: (state, action) => {
      const { ItemCode, Qty } = action.payload;

      const item = state.items.find(
        i => i.ItemCode === ItemCode
      );

      if (item) {
        item.Qty = Number(Qty) || 0;
      }
    },

    /* ================= REMOVE ================= */
    removeFromArchive: (state, action) => {
      state.items = state.items.filter(
        item => item.ItemCode !== action.payload
      );
    },

    /* ================= CLEAR ================= */
    clearArchive: (state) => {
      state.items = [];
    },
  },
});

export const {
  addToArchive,
  updateArchiveQty,
  removeFromArchive,
  clearArchive,
} = archiveSlice.actions;

export default archiveSlice.reducer;