"use client";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { RobotCheck } from "@/components/ui/robot-check";
import { Loader } from "@/components/ui/loader";
import { motion } from "framer-motion";
import { Database, GitBranch, Zap } from "lucide-react";
import { staggerContainer, slideUp } from "@/lib/motion-variants";

export default function PremiumShowcase() {
    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
            <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container flex h-14 items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded bg-brand-red">
                            <svg
                                className="h-5 w-5 text-white"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 10V3L4 14h7v7l9-11h-7z"
                                />
                            </svg>
                        </div>
                        <h1 className="text-lg font-semibold tracking-tight">
                            RPlus <span className="text-brand-red">Admin</span>
                        </h1>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm">
                            Documentation
                        </Button>
                        <Button variant="primary" size="sm">
                            Get Started
                        </Button>
                    </div>
                </div>
            </header>

            <main className="container py-12">
                <motion.div
                    variants={staggerContainer}
                    initial="hidden"
                    animate="show"
                    className="space-y-12"
                >
                    {/* Hero Section */}
                    <motion.div variants={slideUp} className="space-y-4">
                        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm cursor-default">
                            <div className="h-1.5 w-1.5 rounded-full bg-brand-red" />
                            <span className="text-muted-foreground">
                                Premium Corporate Design System
                            </span>
                        </div>
                        <h2 className="text-5xl font-bold tracking-tight">
                            Enterprise-Grade
                            <br />
                            <span className="text-brand-red">Components</span>
                        </h2>
                        <p className="max-w-2xl text-lg text-muted-foreground">
                            Built for CRM, Kanban, Node Editors, and professional dashboards.
                            Powered by GSAP and Framer Motion for commercial-quality
                            animations.
                        </p>
                    </motion.div>

                    {/* Button Showcase */}
                    <motion.div variants={slideUp}>
                        <Card>
                            <CardHeader>
                                <CardTitle>Premium Buttons</CardTitle>
                                <CardDescription>
                                    Narrower design (36px), multiple states, subtle micro-interactions
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {/* Variants */}
                                <div className="space-y-3">
                                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                        Variants
                                    </h4>
                                    <div className="flex flex-wrap gap-3">
                                        <Button variant="primary">Primary Action</Button>
                                        <Button variant="secondary">Secondary</Button>
                                        <Button variant="outline">Outline</Button>
                                        <Button variant="ghost">Ghost</Button>
                                        <Button variant="danger">Danger</Button>
                                    </div>
                                </div>

                                {/* Sizes */}
                                <div className="space-y-3">
                                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                        Sizes
                                    </h4>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <Button size="sm">Small</Button>
                                        <Button size="default">Default</Button>
                                        <Button size="lg">Large</Button>
                                        <Button size="icon">
                                            <svg
                                                className="h-4 w-4"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M13 10V3L4 14h7v7l9-11h-7z"
                                                />
                                            </svg>
                                        </Button>
                                    </div>
                                </div>

                                {/* States */}
                                <div className="space-y-3">
                                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                        States
                                    </h4>
                                    <div className="flex flex-wrap gap-3">
                                        <Button>Normal</Button>
                                        <Button loading>Loading</Button>
                                        <Button disabled>Disabled</Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Color System */}
                    <motion.div variants={slideUp}>
                        <Card>
                            <CardHeader>
                                <CardTitle>Brand Colors</CardTitle>
                                <CardDescription>
                                    Custom corporate palette - Red, Dark, Charcoal
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                                    <div className="space-y-2">
                                        <div className="h-24 rounded-lg bg-brand-red flex items-center justify-center">
                                            <span className="text-white font-semibold text-sm">
                                                #E31E24
                                            </span>
                                        </div>
                                        <p className="text-sm font-medium">Brand Red</p>
                                        <p className="text-xs text-muted-foreground">
                                            Primary actions, CTAs
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="h-24 rounded-lg bg-brand-dark border border-border flex items-center justify-center">
                                            <span className="text-white font-semibold text-sm">
                                                #171717
                                            </span>
                                        </div>
                                        <p className="text-sm font-medium">Dark</p>
                                        <p className="text-xs text-muted-foreground">
                                            Main background
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="h-24 rounded-lg bg-brand-charcoal border border-border flex items-center justify-center">
                                            <span className="text-white font-semibold text-sm">
                                                #252525
                                            </span>
                                        </div>
                                        <p className="text-sm font-medium">Charcoal</p>
                                        <p className="text-xs text-muted-foreground">
                                            Elevated surfaces
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="h-24 rounded-lg bg-white flex items-center justify-center">
                                            <span className="text-brand-dark font-semibold text-sm">
                                                #FFFFFF
                                            </span>
                                        </div>
                                        <p className="text-sm font-medium">White</p>
                                        <p className="text-xs text-muted-foreground">
                                            Text, foreground
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Enterprise Components Preview */}
                    <motion.div variants={slideUp}>
                        <Card>
                            <CardHeader>
                                <CardTitle>Enterprise Components</CardTitle>
                                <CardDescription>
                                    Professional components for business applications
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid gap-4 md:grid-cols-3">
                                    <div className="rounded-lg border border-border bg-surface p-6 space-y-3 cursor-pointer transition-colors hover:bg-surface-hover">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-background">
                                            <Database className="h-6 w-6 text-foreground" />
                                        </div>
                                        <h3 className="font-semibold">CRM DataTable</h3>
                                        <p className="text-sm text-muted-foreground">
                                            Virtual scrolling, inline editing, sortable columns with
                                            smooth animations
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-border bg-surface p-6 space-y-3 cursor-pointer transition-colors hover:bg-surface-hover">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-background">
                                            <GitBranch className="h-6 w-6 text-foreground" />
                                        </div>
                                        <h3 className="font-semibold">Kanban Board</h3>
                                        <p className="text-sm text-muted-foreground">
                                            Drag & drop with GSAP animations, WIP limits, collapsible
                                            columns
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-border bg-surface p-6 space-y-3 cursor-pointer transition-colors hover:bg-surface-hover">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-background">
                                            <Zap className="h-6 w-6 text-foreground" />
                                        </div>
                                        <h3 className="font-semibold">Node Editor</h3>
                                        <p className="text-sm text-muted-foreground">
                                            Canvas with pan/zoom, bezier connections, animated node
                                            creation
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Robot Check Section */}
                    <motion.div variants={slideUp}>
                        <Card>
                            <CardHeader>
                                <CardTitle>Robot Verification</CardTitle>
                                <CardDescription>
                                    Premium CAPTCHA-style component with automatic verification modes
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid gap-4 md:grid-cols-3">
                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                            Manual
                                        </h4>
                                        <RobotCheck mode="manual" autoStart onVerify={(verified) => console.log("Manual:", verified)} />
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                            Auto-Success
                                        </h4>
                                        <RobotCheck mode="auto-success" autoStart onVerify={(verified) => console.log("Auto-success:", verified)} />
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                            Auto-Retry
                                        </h4>
                                        <RobotCheck mode="auto-retry" autoStart onVerify={(verified) => console.log("Auto-retry:", verified)} />
                                    </div>
                                </div>

                                <div className="space-y-2 text-sm text-muted-foreground pt-4 border-t border-border">
                                    <p className="flex items-center gap-2">
                                        <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                        Manual: Auto-starts, user verifies successfully
                                    </p>
                                    <p className="flex items-center gap-2">
                                        <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                        Auto-Success: Auto-starts and passes verification
                                    </p>
                                    <p className="flex items-center gap-2">
                                        <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                        Auto-Retry: Auto-starts, fails with red X, click to retry
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Loader Showcase */}
                    <motion.div variants={slideUp}>
                        <Card>
                            <CardHeader>
                                <CardTitle>System Loader</CardTitle>
                                <CardDescription>
                                    Premium loading indicators - Spinner and Dots variants
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-8">
                                {/* Spinner Variant */}
                                <div className="space-y-4">
                                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                        Spinner
                                    </h4>
                                    <div className="grid grid-cols-5 gap-8">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="flex h-16 items-center justify-center">
                                                <Loader size="xs" variant="spinner" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-xs font-medium text-foreground">XS</p>
                                                <p className="text-[10px] text-muted-foreground">12×12px</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="flex h-16 items-center justify-center">
                                                <Loader size="sm" variant="spinner" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-xs font-medium text-foreground">SM</p>
                                                <p className="text-[10px] text-muted-foreground">16×16px</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="flex h-16 items-center justify-center">
                                                <Loader size="md" variant="spinner" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-xs font-medium text-foreground">MD</p>
                                                <p className="text-[10px] text-muted-foreground">24×24px</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="flex h-16 items-center justify-center">
                                                <Loader size="lg" variant="spinner" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-xs font-medium text-foreground">LG</p>
                                                <p className="text-[10px] text-muted-foreground">32×32px</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="flex h-16 items-center justify-center">
                                                <Loader size="xl" variant="spinner" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-xs font-medium text-foreground">XL</p>
                                                <p className="text-[10px] text-muted-foreground">48×48px</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Dots Variant */}
                                <div className="space-y-4">
                                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                        Dots
                                    </h4>
                                    <div className="grid grid-cols-5 gap-8">
                                        {["xs", "sm", "md", "lg", "xl"].map((size) => (
                                            <div key={size} className="flex flex-col items-center gap-3">
                                                <div className="flex h-16 items-center justify-center">
                                                    <Loader size={size as any} variant="dots" />
                                                </div>
                                                <p className="text-xs font-medium text-foreground uppercase">{size}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Color Variants */}
                                <div className="space-y-4 pt-4 border-t border-border">
                                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                                        Color Variants
                                    </h4>
                                    <div className="flex items-center gap-8">
                                        <div className="flex flex-col items-center gap-3">
                                            <Loader size="lg" variant="spinner" color="primary" />
                                            <p className="text-xs font-medium text-foreground">Primary (Red)</p>
                                        </div>
                                        <div className="flex flex-col items-center gap-3 bg-brand-red rounded-lg p-4">
                                            <Loader size="lg" variant="spinner" color="white" />
                                            <p className="text-xs font-medium text-white">White</p>
                                        </div>
                                        <div className="flex flex-col items-center gap-3">
                                            <Loader size="lg" variant="spinner" color="muted" />
                                            <p className="text-xs font-medium text-foreground">Muted</p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Animation Showcase */}
                    <motion.div variants={slideUp}>
                        <Card>
                            <CardHeader>
                                <CardTitle>Animation System</CardTitle>
                                <CardDescription>
                                    GSAP + Framer Motion for 60fps micro-interactions
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid gap-6 md:grid-cols-2">
                                    <div className="space-y-3">
                                        <h4 className="text-sm font-medium">GSAP Presets</h4>
                                        <ul className="space-y-2 text-sm text-muted-foreground">
                                            <li className="flex items-center gap-2">
                                                <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                Button hover/press micro-interactions
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                Subtle entrance animations
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                Input focus transitions
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                Loading spinners
                                            </li>
                                        </ul>
                                    </div>
                                    <div className="space-y-3">
                                        <h4 className="text-sm font-medium">Framer Motion</h4>
                                        <ul className="space-y-2 text-sm text-muted-foreground">
                                            <li className="flex items-center gap-2">
                                                <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                Stagger children animations
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                Modal/dialog transitions
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                Page transitions
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <div className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                Layout animations
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Footer CTA */}
                    <motion.div variants={slideUp} className="text-center space-y-6 py-12">
                        <h3 className="text-3xl font-bold">
                            Ready to build enterprise apps?
                        </h3>
                        <p className="text-muted-foreground max-w-xl mx-auto">
                            Premium components, commercial animations, and corporate aesthetics
                            - everything you need for professional dashboards.
                        </p>
                        <div className="flex items-center justify-center gap-3">
                            <Button size="lg">Start Building</Button>
                            <Button variant="outline" size="lg">
                                View Documentation
                            </Button>
                        </div>
                    </motion.div>
                </motion.div>
            </main>

            {/* Footer */}
            <footer className="border-t border-border mt-24">
                <div className="container py-8 text-center text-sm text-muted-foreground">
                    <p>
                        Built with Next.js, Tailwind CSS, GSAP, and Framer Motion
                    </p>
                </div>
            </footer>
        </div>
    );
}
