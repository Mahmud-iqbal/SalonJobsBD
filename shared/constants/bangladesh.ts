export const DIVISIONS = [
	"DHAKA",
	"CHITTAGONG",
	"RAJSHAHI",
	"KHULNA",
	"SYLHET",
	"BARISHAL",
	"RANGPUR",
	"Mymensingh",
] as const;
export type Division = (typeof DIVISIONS)[number];

export const DISTRICTS: Record<Division, readonly string[]> = {
	DHAKA: [
		"Dhaka",
		"Faridpur",
		"Gazipur",
		"Gopalganj",
		"Kishoreganj",
		"Madaripur",
		"Manikganj",
		"Munshiganj",
		"Narayanganj",
		"Narsingdi",
		"Rajbari",
		"Shariatpur",
		"Tangail",
	] as const,
	CHITTAGONG: [
		"Chittagong",
		"Bandarban",
		"Brahmanbaria",
		"Chandpur",
		"Comilla",
		"Cox's Bazar",
		"Feni",
		"Khagrachhari",
		"Lakshmipur",
		"Noakhali",
		"Rangamati",
	] as const,
	RAJSHAHI: [
		"Rajshahi",
		"Bogura",
		"Chapainawabganj",
		"Joypurhat",
		"Naogaon",
		"Natore",
		"Pabna",
		"Sirajganj",
	] as const,
	KHULNA: [
		"Khulna",
		"Bagerhat",
		"Jashore",
		"Jhalkathi",
		"Magura",
		"Narail",
		"Satkhira",
	] as const,
	SYLHET: ["Sylhet", "Habiganj", "Moulvibazar", "Sunamganj"] as const,
	BARISHAL: [
		"Barishal",
		"Barguna",
		"Bhola",
		"Jhalokathi",
		"Patuakhali",
		"Pirojpur",
	] as const,
	RANGPUR: [
		"Rangpur",
		"Dinajpur",
		"Gaibandha",
		"Kurigram",
		"Lalmonirhat",
		"Nilphamari",
		"Panchagarh",
		"Thakurgaon",
	] as const,
	Mymensingh: ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"] as const,
} as const;

export const EMPLOYMENT_PREFERENCES = [
	"FULL_TIME",
	"PART_TIME",
	"CONTRACT",
	"FREELANCE",
	"ANY",
] as const;
export type EmploymentPreference = (typeof EMPLOYMENT_PREFERENCES)[number];

export const EMPLOYMENT_LABELS: Record<EmploymentPreference, string> = {
	FULL_TIME: "Full Time",
	PART_TIME: "Part Time",
	CONTRACT: "Contract",
	FREELANCE: "Freelance",
	ANY: "Any",
};
