// import { createSlice } from '@reduxjs/toolkit';

// const initialState = {
//   items: [],
// };

// const cartSlice = createSlice({
//   name: 'cart',
//   initialState,
//   reducers: {
//     // ADD ITEM TO CART
//     addToCart: (state, action) => {
//       const newItem = action.payload;

//       const existing = state.items.find(
//         i => i.ItemCode === newItem.ItemCode
//       );

//       if (existing) {
//         existing.Qty += newItem.Qty || 1;
//       } else {
//         state.items.push({
//           ItemCode: newItem.ItemCode,
//           ItemNameEnglish: newItem.ItemNameEnglish,
//           ItemNameMarathi: newItem.ItemName,   // ✅ SAVE MARATHI NAME HERE
//           Qty: newItem.Qty || 1,
//           Rate: newItem.Rate,
//         });
//       }
//     },

//     // REMOVE ITEM FROM CART
//     removeFromCart: (state, action) => {
//       state.items = state.items.filter(i => i.ItemCode !== action.payload);
//     },

//     // UPDATE QTY FROM TextInput
//     updateQty: (state, action) => {
//       const { itemCode, qty } = action.payload;
//       const item = state.items.find(i => i.ItemCode === itemCode);

//       if (!item) return;

//       // allow empty typing
//       if (qty === '' || qty === null) {
//         item.Qty = '';
//         return;
//       }

//       const num = Number(qty);
//       if (isNaN(num)) return;

//       item.Qty = num; // DO NOT REMOVE WHEN 0
//     },

//     // INCREASE QTY BUTTON
//     increaseQty: (state, action) => {
//       const item = state.items.find(i => i.ItemCode === action.payload);
//       if (item) item.Qty += 1;
//     },

//     // DECREASE QTY BUTTON
//     decreaseQty: (state, action) => {
//       const item = state.items.find(i => i.ItemCode === action.payload);

//       if (!item) return;

//       if (item.Qty > 0) {
//         item.Qty -= 1; // DO NOT REMOVE IF IT BECOMES 0
//       }
//     },

//     // CLEAR CART
//     clearCart: state => {
//       state.items = [];
//     },
//   },
// });

// export const {
//   addToCart,
//   removeFromCart,
//   updateQty,
//   increaseQty,
//   decreaseQty,
//   clearCart,
// } = cartSlice.actions;

// export default cartSlice.reducer;

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [],
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    // ADD ITEM TO CART
    addToCart: (state, action) => {
      const newItem = action.payload;

      const existing = state.items.find(i => i.ItemCode === newItem.ItemCode);

      if (existing) {
        // When adding an item that already exists, overwrite the qty with the latest value.
        // This avoids merging quantities across multiple "Add to Cart" actions.
        existing.Qty = Number(newItem.Qty) || 0;
        existing.Rate = Number(newItem.Rate) || existing.Rate;

        // 🔥 PRESERVE TEMPLATE INFO (IMPORTANT)
        if (newItem.fromTemplate === true) {
          existing.fromTemplate = true;
          existing.templateId = newItem.templateId ?? null;
        }
      } else {
        state.items.push({
          ItemCode: newItem.ItemCode,

          ItemNameEnglish: newItem.ItemNameEnglish,
          ItemNameMarathi: newItem.ItemNameMarathi,

          Qty: Number(newItem.Qty) || 1,
          Rate: Number(newItem.Rate) || 0,

          // ⭐ ADD THESE
          deptCode: newItem.deptCode ?? null,
          agentCode: newItem.agentCode ?? null,

          // AGENT RATES
          AgentRate: newItem.AgentRate ?? 0,
          AgentRate1: newItem.AgentRate1 ?? 0,

          // TEMPLATE INFO
          fromTemplate: newItem.fromTemplate === true,
          templateId: newItem.templateId ?? null,
        });
      }
    },

    // REMOVE ITEM FROM CART
    removeFromCart: (state, action) => {
      state.items = state.items.filter(i => i.ItemCode !== action.payload);
    },

    // UPDATE QTY
    updateQty: (state, action) => {
      const { itemCode, qty } = action.payload;
      const item = state.items.find(i => i.ItemCode === itemCode);

      if (!item) return;

      if (qty === '' || qty === null) {
        item.Qty = '';
        return;
      }

      const num = Number(qty);
      if (!isNaN(num)) item.Qty = num;
    },

    increaseQty: (state, action) => {
      const item = state.items.find(i => i.ItemCode === action.payload);
      if (item) item.Qty += 1;
    },

    decreaseQty: (state, action) => {
      const item = state.items.find(i => i.ItemCode === action.payload);
      if (item && item.Qty > 0) item.Qty -= 1;
    },

    clearCart: state => {
      state.items = [];
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  updateQty,
  increaseQty,
  decreaseQty,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;
