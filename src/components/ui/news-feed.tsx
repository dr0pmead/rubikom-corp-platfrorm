"use client";

import { Icon } from '@gravity-ui/uikit';
import { Heart, Comment, ArrowUpFromSquare, Paperclip, Ellipsis } from '@gravity-ui/icons';
import { useState } from 'react';

interface Comment {
    id: string;
    author: {
        name: string;
        initials: string;
    };
    content: string;
    timestamp: string;
}

interface NewsPostProps {
    author: {
        name: string;
        initials: string;
        position?: string;
        avatar?: string;
    };
    timestamp: string;
    content: string;
    attachments?: {
        type: 'image' | 'file' | 'link';
        url: string;
        name?: string;
    }[];
    likes?: number;
    commentsData?: Comment[];
    shares?: number;
}

export function NewsPost({
    author,
    timestamp,
    content,
    attachments = [],
    likes = 0,
    commentsData = [],
    shares = 0
}: NewsPostProps) {
    const [isLiked, setIsLiked] = useState(false);
    const [likeCount, setLikeCount] = useState(likes);
    const [showAllComments, setShowAllComments] = useState(false);
    const [showCommentInput, setShowCommentInput] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [comments, setComments] = useState<Comment[]>(commentsData);

    const handleLike = () => {
        setIsLiked(!isLiked);
        setLikeCount(isLiked ? likeCount - 1 : likeCount + 1);
    };

    const handleAddComment = () => {
        if (newComment.trim()) {
            const comment: Comment = {
                id: Date.now().toString(),
                author: {
                    name: 'Вы',
                    initials: 'АД'
                },
                content: newComment,
                timestamp: 'Только что'
            };
            setComments([...comments, comment]);
            setNewComment('');
            setShowCommentInput(false);
        }
    };

    const visibleComments = showAllComments ? comments : comments.slice(0, 2);
    const hiddenCommentsCount = comments.length - 2;

    return (
        <div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="group bg-card rounded-[24px] p-7 hover:shadow-xl transition-all duration-300"
            style={{
                boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.05)',
            }}
        >
            {/* Header */}
            <div className="flex items-start justify-between mb-5">
                <div className="flex items-start gap-3.5">
                    {/* Avatar */}
                    <div className="flex-shrink-0 w-11 h-11 rounded-[14px] bg-foreground/[0.08] flex items-center justify-center">
                        <span className="text-[13px] font-bold text-foreground/70">{author.initials}</span>
                    </div>

                    {/* Author Info */}
                    <div>
                        <h4 className="text-[15px] font-semibold text-foreground leading-tight">{author.name}</h4>
                        {author.position && (
                            <p className="text-[13px] text-foreground/60 mt-0.5 font-medium">{author.position}</p>
                        )}
                        <p className="text-[12px] text-foreground/45 mt-1 font-medium">{timestamp}</p>
                    </div>
                </div>

                {/* More Actions */}
                <button className="opacity-0 group-hover:opacity-100 w-8 h-8 rounded-[10px] hover:bg-foreground/5 flex items-center justify-center transition-all">
                    <Icon data={Ellipsis} size={16} className="text-foreground/50" />
                </button>
            </div>

            {/* Content */}
            <div className="mb-5">
                <p className="text-[14.5px] text-foreground/90 leading-[1.6] whitespace-pre-wrap">{content}</p>
            </div>

            {/* Attachments */}
            {attachments.length > 0 && (
                <div className="mb-5 space-y-2.5">
                    {attachments.map((attachment, index) => (
                        <div
                            key={index}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-center gap-3 p-3.5 bg-foreground/[0.03] rounded-[14px] hover:bg-foreground/[0.05] transition-colors cursor-pointer border border-foreground/[0.06]"
                        >
                            <div className="w-9 h-9 rounded-[10px] bg-foreground/[0.06] flex items-center justify-center">
                                <Icon data={Paperclip} size={16} className="text-foreground/60" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[13px] font-semibold text-foreground truncate">
                                    {attachment.name || 'Файл'}
                                </p>
                                <p className="text-[11px] text-foreground/50 font-medium mt-0.5">
                                    {attachment.type === 'image' ? 'Изображение' : 'Документ'}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Actions Bar */}
            <div className="flex items-center gap-1 pt-4 border-t border-foreground/[0.06]">
                <div
                    whileTap={{ scale: 0.95 }}
                    onClick={handleLike}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] transition-all ${isLiked
                            ? 'text-brand-red bg-brand-red/10'
                            : 'text-foreground/60 hover:text-foreground hover:bg-foreground/[0.04]'
                        }`}
                >
                    <Icon data={Heart} size={17} />
                    {likeCount > 0 && <span className="text-[13px] font-semibold">{likeCount}</span>}
                </div>

                <div
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowCommentInput(!showCommentInput)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-foreground/60 hover:text-foreground hover:bg-foreground/[0.04] rounded-[10px] transition-all"
                >
                    <Icon data={Comment} size={17} />
                    {comments.length > 0 && <span className="text-[13px] font-semibold">{comments.length}</span>}
                </div>

                <div
                    whileTap={{ scale: 0.95 }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-foreground/60 hover:text-foreground hover:bg-foreground/[0.04] rounded-[10px] transition-all"
                >
                    <Icon data={ArrowUpFromSquare} size={17} />
                    {shares > 0 && <span className="text-[13px] font-semibold">{shares}</span>}
                </div>
            </div>

            {/* Comments Section */}
            
                {comments.length > 0 && (
                    <div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="mt-5 pt-5 border-t border-foreground/[0.06] space-y-4"
                    >
                        {/* Show All Comments Toggle */}
                        {!showAllComments && hiddenCommentsCount > 0 && (
                            <div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                onClick={() => setShowAllComments(true)}
                                className="text-[13px] text-foreground/60 hover:text-brand-red font-semibold transition-colors"
                            >
                                Показать все комментарии ({comments.length})
                            </div>
                        )}

                        {/* Comments List */}
                        
                            {visibleComments.map((comment, index) => (
                                <div
                                    key={comment.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    transition={{ delay: index * 0.05 }}
                                    className="flex gap-3"
                                >
                                    <div className="flex-shrink-0 w-9 h-9 rounded-[12px] bg-foreground/[0.08] flex items-center justify-center">
                                        <span className="text-[11px] font-bold text-foreground/70">{comment.author.initials}</span>
                                    </div>
                                    <div className="flex-1 bg-foreground/[0.03] rounded-[14px] p-3.5">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-[13px] font-semibold text-foreground">{comment.author.name}</span>
                                            <span className="text-[11px] text-foreground/45">{comment.timestamp}</span>
                                        </div>
                                        <p className="text-[13px] text-foreground/90 leading-[1.5]">{comment.content}</p>
                                    </div>
                                </div>
                            ))}
                        

                        {/* Collapse Comments */}
                        {showAllComments && comments.length > 2 && (
                            <div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                onClick={() => setShowAllComments(false)}
                                className="text-[13px] text-foreground/60 hover:text-brand-red font-semibold transition-colors"
                            >
                                Скрыть комментарии
                            </div>
                        )}
                    </div>
                )}
            

            {/* Comment Input */}
            
                {showCommentInput && (
                    <div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="mt-5 pt-5 border-t border-foreground/[0.06]"
                    >
                        <div className="flex gap-3">
                            <div className="flex-shrink-0 w-9 h-9 rounded-[12px] bg-foreground/[0.08] flex items-center justify-center">
                                <span className="text-[11px] font-bold text-foreground/70">АД</span>
                            </div>
                            <div className="flex-1">
                                <input
                                    type="text"
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                                    placeholder="Добавить комментарий..."
                                    className="w-full px-4 py-2.5 bg-foreground/[0.03] border border-foreground/[0.06] rounded-[12px] text-[13px] text-foreground placeholder:text-foreground/50 focus:outline-none focus:border-brand-red/30 focus:bg-foreground/[0.04] transition-all"
                                    autoFocus
                                />
                                <div className="flex gap-2 mt-2">
                                    <button
                                        onClick={handleAddComment}
                                        className="px-4 py-1.5 bg-brand-red text-white rounded-[10px] text-[12px] font-semibold hover:bg-brand-red/90 transition-colors"
                                    >
                                        Отправить
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowCommentInput(false);
                                            setNewComment('');
                                        }}
                                        className="px-4 py-1.5 text-foreground/70 hover:text-foreground text-[12px] font-semibold transition-colors"
                                    >
                                        Отмена
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            
        </div>
    );
}

interface NewsFeedProps {
    posts: NewsPostProps[];
}

export function NewsFeed({ posts }: NewsFeedProps) {
    return (
        <div className="space-y-5">
            {posts.map((post, index) => (
                <NewsPost key={index} {...post} />
            ))}
        </div>
    );
}
