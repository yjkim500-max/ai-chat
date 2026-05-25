"use client";

import { Component, ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ChatErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col items-center justify-center h-[100dvh] gap-4 text-sm text-muted-foreground">
          <p>오류가 발생했습니다.</p>
          <p className="text-xs font-mono text-destructive">{this.state.error.message}</p>
          <Button variant="outline" onClick={() => this.setState({ error: null })}>
            다시 시도
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
