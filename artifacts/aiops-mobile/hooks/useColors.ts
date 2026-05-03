import colors from "@/constants/colors";

/**
 * Returns dark theme tokens — AIOps is always dark.
 */
export function useColors() {
  const palette = (colors as Record<string, typeof colors.dark>).dark ?? colors.light;
  return { ...palette, radius: colors.radius };
}
